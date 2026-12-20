import type { Schemas } from "@kubesec/api-client";
import { Fail, id, notFound, perUser, signedIn, type Call, type router } from "./http.ts";
import {
  allSessions,
  endSession,
  isLive,
  labSettings,
  LAB_TEMPLATE,
  start,
  templates,
  type Template,
} from "./labs.ts";

/**
 * The admin labs API (step 13 contract): overview, sessions, settings and the template editor.
 * Sessions are the learners' sessions of the lab fixture (shared by every test, so tests look for
 * their own user's). Settings and templates are per admin, like the rest of the admin fixture, so
 * a test that pauses new sessions or publishes a version changes only its own copy; the admin's
 * own test runs obey its copy of the kill switch.
 */

type Version = {
  version: number;
  status: Schemas["TemplateStatus"];
  source: string;
  createdAt: string;
  publishedAt: string | null;
};
type Stored = { id: string; versions: Version[]; lastTestRun: string | null };

const AT = "2026-12-01T09:00:00Z";
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const STATUS_MOVES: Record<Schemas["TemplateStatus"], Schemas["TemplateStatus"][]> = {
  draft: ["testing", "published"],
  testing: ["draft", "published"],
  published: ["disabled"],
  disabled: ["published"],
};

/** A template as its author writes it (the fixture's templates, in the contract's format). */
export function yamlOf(template: Template, version = template.version): string {
  const lines = [
    `id: ${template.id}`,
    `version: ${version}`,
    `title: "${template.title}"`,
    `description: "${template.description}"`,
    `kind: ${template.kind}`,
    ...(template.playground ? ["playground: true"] : []),
    ...(template.category ? [`category: ${template.category}`] : []),
    `access: { plan: ${template.plan} }`,
    `resources: { cpu: "1", memory: "1Gi", ttl_minutes: ${template.ttlMinutes}, extend_minutes: ${template.extendMinutes}, max_extends: ${template.maxExtends} }`,
  ];
  if (template.kind === "k8s" && !template.playground)
    lines.push(
      "setup:",
      "  - apply:",
      "      manifest: |",
      "        apiVersion: v1",
      "        kind: Namespace",
      "        metadata:",
      "          name: team-a",
      "        ---",
      "        apiVersion: v1",
      "        kind: Pod",
      "        metadata:",
      "          name: debug",
      "          namespace: team-a",
    );
  if (template.tasks.length) {
    lines.push("tasks:");
    for (const task of template.tasks)
      lines.push(
        `  - id: ${task.id}`,
        `    text: "${task.text}"`,
        `    checks: [${task.checks.map((check) => check.id).join(", ")}]`,
      );
    lines.push("checks:");
    for (const check of template.tasks.flatMap((task) => task.checks))
      lines.push(
        check.prompt
          ? `  - { id: ${check.id}, type: answer, prompt: "${check.prompt}", expect: "{error_id}", points: ${check.points} }`
          : `  - { id: ${check.id}, type: k8s_resource, title: "${check.title}", points: ${check.points} }`,
      );
    lines.push(`pass_points: ${template.passPoints}`);
  }
  return `${lines.join("\n")}\n`;
}

/** What the validator of the API says, for the cases the tests need: line, column and path. */
export function validate(source: string): Schemas["TemplateValidation"] {
  const lines = source.split("\n");
  const errors: Schemas["TemplateError"][] = [];
  const field = (name: string) => {
    const index = lines.findIndex((line) => line.startsWith(`${name}:`));
    if (index < 0) {
      errors.push({
        line: null,
        column: null,
        path: `/${name}`,
        message: `missing property ${name}`,
      });
      return null;
    }
    const raw = lines[index]!.slice(name.length + 1);
    const value = raw.trim().replace(/^"(.*)"$/, "$1");
    return { line: index + 1, column: name.length + 2 + raw.indexOf(raw.trim()), value };
  };
  lines.forEach((line, i) => {
    const tab = line.search(/^\s*\t/);
    if (tab >= 0)
      errors.push({ line: i + 1, column: 1, path: null, message: "tabs are not allowed in YAML" });
  });
  const templateId = field("id");
  if (templateId && !ID.test(templateId.value))
    errors.push({
      ...templateId,
      path: "/id",
      message: `"${templateId.value}" does not match ^[a-z0-9]+(-[a-z0-9]+)*$`,
    });
  field("title");
  const kind = field("kind");
  if (kind && kind.value !== "k8s" && kind.value !== "linux")
    errors.push({
      ...kind,
      path: "/kind",
      message: `"${kind.value}" is not one of "k8s", "linux"`,
    });
  field("resources");
  const ordered = errors
    .map(({ line, column, path, message }) => ({ line, column, path, message }))
    .sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  if (ordered.length) return { valid: false, errors: ordered, objects: null };
  return {
    valid: true,
    errors: [],
    objects: lines.filter((line) => /^\s*apiVersion:/.test(line)).length,
  };
}

const idOf = (source: string) => /^id:\s*(\S+)/m.exec(source)?.[1] ?? "";
const titleOf = (source: string) => /^title:\s*"?(.*?)"?\s*$/m.exec(source)?.[1] ?? idOf(source);
const kindOf = (source: string): Schemas["EnvironmentKind"] =>
  /^kind:\s*linux/m.test(source) ? "linux" : "k8s";
const withVersion = (source: string, version: number) =>
  /^version:/m.test(source)
    ? source.replace(/^version:.*$/m, `version: ${version}`)
    : source.replace(/^(id:.*)$/m, `$1\nversion: ${version}`);

/** A template of the editor as the lab fixture starts it (test runs). */
function runnable(stored: Stored, version: Version): Template {
  const known = templates.find((template) => template.id === stored.id);
  if (known) return { ...known, version: version.version };
  return {
    id: stored.id,
    version: version.version,
    title: titleOf(version.source),
    description: "",
    kind: kindOf(version.source),
    plan: "free",
    ttlMinutes: 30,
    extendMinutes: 15,
    maxExtends: 1,
    passPoints: 0,
    tasks: [],
    hints: [],
    playground: /^playground:\s*true/m.test(version.source),
    category: null,
  };
}

const fromFixture = (template: Template): Stored => {
  const versions: Version[] = [];
  for (let v = 1; v <= template.version; v += 1)
    versions.unshift({
      version: v,
      status: v === template.version ? "published" : "disabled",
      source: yamlOf(template, v),
      createdAt: AT,
      publishedAt: AT,
    });
  return { id: template.id, versions, lastTestRun: null };
};

/** Each admin's copy: the fixture's templates, one being tested, and the kill switch. */
const stateOf = perUser(() => {
  const netpol: Template = {
    ...templates[1]!,
    id: "netpol-default-deny",
    title: "NetworkPolicy default-deny",
    description: "team-a namespaceʼidagi podlar orasidagi trafikni bloklang, DNSʼga ruxsat bering.",
    playground: false,
    category: "Tarmoq",
  };
  const testing = fromFixture(netpol);
  testing.versions[0] = { ...testing.versions[0]!, status: "testing", publishedAt: null };
  return {
    templates: [...templates.map(fromFixture), testing],
    settings: { ...labSettings },
  };
});

let users = 0x9800;
const userIds = new Map<string, string>();
const userId = (email: string) => {
  const known = userIds.get(email);
  if (known) return known;
  const created = id(++users);
  userIds.set(email, created);
  return created;
};

type Entry = ReturnType<typeof allSessions>[number];

const item = ({ user, session }: Entry): Schemas["AdminSessionItem"] => ({
  id: session.id,
  userId: userId(user),
  userName: user,
  purpose: session.purpose,
  state: session.state,
  templateId: session.templateId,
  title: session.title,
  readyAt: session.readyAt ?? null,
  expiresAt: session.expiresAt ?? null,
  pool: session.kind === "k8s" ? "lab-k8s-01" : "lab-vm-01",
});

const summary = (stored: Stored): Schemas["TemplateSummary"] => {
  const newest = stored.versions[0]!;
  const published = stored.versions.find((version) => version.status === "published");
  const known = templates.find((template) => template.id === stored.id);
  return {
    id: stored.id,
    title: titleOf(newest.source),
    kind: kindOf(newest.source),
    playground: /^playground:\s*true/m.test(newest.source),
    status: newest.status,
    version: newest.version,
    publishedVersion: published?.version ?? null,
    courseCode: stored.id === LAB_TEMPLATE ? "POD-210" : null,
    medianMinutes: known && !known.playground ? 18 : null,
    passRate: known && !known.playground ? 64 : null,
  };
};

const detail = (stored: Stored, version: Version): Schemas["AdminTemplate"] => {
  const run = allSessions().find(({ session }) => session.id === stored.lastTestRun);
  return {
    id: stored.id,
    version: version.version,
    status: version.status,
    source: version.source,
    createdAt: version.createdAt,
    publishedAt: version.publishedAt,
    versions: stored.versions.map(({ version: v, status, createdAt }) => ({
      version: v,
      status,
      createdAt,
    })),
    lastTestRun: run ? structuredClone(run.session) : null,
  };
};

const invalid = (source: string) => {
  const result = validate(source);
  if (result.valid) return;
  const first = result.errors[0]!;
  throw new Fail(422, "unprocessable", `${first.path ?? ""} ${first.message}`.trim());
};

const sourceOf = (call: Call) => (call.body as Schemas["TemplateSource"]).source ?? "";

export function labsAdmin({ get, post, put }: ReturnType<typeof router>) {
  /** Like core-api, only for administrators. */
  const admins = (call: Call) => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    return { caller, state: stateOf(caller) };
  };
  const templateOf = (call: Call) => {
    const stored = admins(call).state.templates.find(({ id: tid }) => tid === call.params.id);
    if (!stored) throw notFound();
    return stored;
  };
  const versionOf = (stored: Stored, raw: string | null | undefined) => {
    const found = raw
      ? stored.versions.find(({ version }) => String(version) === raw)
      : stored.versions[0];
    if (!found) throw notFound();
    return found;
  };

  get("/api/v1/admin/labs", (call) => {
    const { state } = admins(call);
    const live = allSessions().filter(({ session }) => isLive(session));
    const counts = new Map<Schemas["SessionState"], number>();
    for (const { session } of live) counts.set(session.state, (counts.get(session.state) ?? 0) + 1);
    const used = (kind: Schemas["EnvironmentKind"]) =>
      live.filter(({ session }) => session.kind === kind).length;
    return {
      pools: [
        {
          name: "lab-k8s-01",
          kind: "k8s",
          capacity: 40,
          environments: 2 + used("k8s"),
          healthy: true,
          version: "1.33",
        },
        {
          name: "lab-vm-01",
          kind: "linux",
          capacity: 8,
          environments: 1 + used("linux"),
          healthy: true,
          version: "Ubuntu 24.04",
        },
      ],
      sessionsByState: [...counts].map(([s, count]) => ({ state: s, count })),
      activeSessions: live.slice(0, 100).map(item),
      settings: state.settings,
      templates: state.templates.map(summary),
    };
  });
  get("/api/v1/admin/labs/sessions", (call) => {
    admins(call);
    return allSessions().slice(-200).reverse().map(item);
  });
  post("/api/v1/admin/labs/sessions/{id}/stop", (call) => {
    admins(call);
    const entry = allSessions().find(({ session }) => session.id === call.params.id);
    if (!entry) throw notFound();
    if (isLive(entry.session)) endSession(entry, "admin");
    return structuredClone(entry.session);
  });
  get("/api/v1/admin/labs/settings", (call) => admins(call).state.settings);
  put("/api/v1/admin/labs/settings", (call) => {
    const { state } = admins(call);
    const body = call.body as Schemas["LabSettings"];
    const numbers = [
      "maxActivePerUser",
      "dailyMinutesPerUser",
      "checkRunsPerMinute",
      "maxQueue",
      "terminalIdleSeconds",
      "terminalsPerUser",
    ] as const;
    const wrong = numbers.find((key) => !Number.isInteger(body[key]) || body[key] < 1);
    if (wrong) throw new Fail(422, "unprocessable", `${wrong} must be at least 1`);
    state.settings = { ...body, paused: Boolean(body.paused) };
    return state.settings;
  });
  // The editor validates through the API; the schema document itself is not needed here.
  get("/api/v1/admin/labs/template-schema", (call) => {
    admins(call);
    return {};
  });
  get("/api/v1/admin/labs/templates", (call) => admins(call).state.templates.map(summary));
  post("/api/v1/admin/labs/templates/validate", (call) => {
    admins(call);
    return validate(sourceOf(call));
  });
  post("/api/v1/admin/labs/templates", (call) => {
    const { state } = admins(call);
    const source = sourceOf(call);
    invalid(source);
    const templateId = idOf(source);
    if (state.templates.some(({ id: tid }) => tid === templateId))
      throw new Fail(409, "lab-template-exists", `template ${templateId} exists`);
    const stored: Stored = {
      id: templateId,
      versions: [
        {
          version: 1,
          status: "draft",
          source: withVersion(source, 1),
          createdAt: new Date().toISOString(),
          publishedAt: null,
        },
      ],
      lastTestRun: null,
    };
    state.templates.push(stored);
    return detail(stored, stored.versions[0]!);
  });
  get("/api/v1/admin/labs/templates/{id}", (call) => {
    const stored = templateOf(call);
    return detail(stored, versionOf(stored, call.query.get("version")));
  });
  put("/api/v1/admin/labs/templates/{id}", (call) => {
    const stored = templateOf(call);
    const source = sourceOf(call);
    invalid(source);
    if (idOf(source) !== stored.id)
      throw new Fail(422, "unprocessable", `the id is ${stored.id}, not ${idOf(source)}`);
    const version = stored.versions[0]!.version + 1;
    const created: Version = {
      version,
      status: "draft",
      source: withVersion(source, version),
      createdAt: new Date().toISOString(),
      publishedAt: null,
    };
    stored.versions.unshift(created);
    return detail(stored, created);
  });
  put("/api/v1/admin/labs/templates/{id}/versions/{version}/status", (call) => {
    const stored = templateOf(call);
    const version = versionOf(stored, call.params.version);
    const { status } = call.body as Schemas["StatusChange"];
    if (!STATUS_MOVES[version.status].includes(status))
      throw new Fail(409, "lab-template-transition", `${version.status} cannot become ${status}`);
    if (status === "published")
      for (const other of stored.versions)
        if (other.status === "published") other.status = "disabled";
    version.status = status;
    if (status === "published") version.publishedAt = new Date().toISOString();
    return detail(stored, version);
  });
  post("/api/v1/admin/labs/templates/{id}/versions/{version}/test-runs", (call) => {
    const { caller, state } = admins(call);
    const stored = templateOf(call);
    const version = versionOf(stored, call.params.version);
    if (version.status === "disabled") throw new Fail(409, "conflict", "the version is disabled");
    if (state.settings.paused) throw new Fail(503, "lab-paused", "new sessions are paused");
    const session = start(caller, runnable(stored, version), "test_run");
    stored.lastTestRun = session.id;
    return session;
  });
}

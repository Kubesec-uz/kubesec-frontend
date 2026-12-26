import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Schemas } from "@kubesec/api-client";
import {
  checkRules,
  missingTexts,
  resolveLesson,
  type Language,
  type VisualData,
} from "@kubesec/visual-lesson/document";
import { dump, load } from "js-yaml";
import { Fail, id, notFound, perUser, signedIn, UZBEK, type Call, type router } from "./http.ts";
import { rolesOf } from "./oidc.ts";

/**
 * Visual lessons (step 21): the administrator's routes with drafts, review, publishing, history,
 * export and import; a teacher's routes for their own (no publishing, returning or importing; a
 * copy in review is closed); the readers' routes; and a small course of its own whose first lesson is a
 * visual lesson. The NetworkPolicy lesson is the file of kubesec-backend
 * (`content/visual/network-policy.yaml`, a copy in packages/visual-lesson/test/fixtures); the
 * other samples are made from it. Every signed-in person has their own copy of the
 * administrator's list, so a test that publishes does not change what the others see; readers
 * always get the seed.
 */

type Data = Schemas["VisualData"];
type Revision = Schemas["VisualRevision"];
type Detail = Schemas["VisualDetail"];

const AT = "2026-12-20T09:00:00Z";
const ADMIN = id(0x9f01);
const FILE = join(
  import.meta.dirname,
  "../../packages/visual-lesson/test/fixtures/network-policy.yaml",
);
const NETWORK_POLICY = (load(readFileSync(FILE, "utf8")) as { slug: string; data: Data }).data;

/** The API's document and this repository's type of it name the same shape. */
const asData = (data: Data) => data as unknown as VisualData;

export const VISUAL = {
  /** Published; public (a docs page and a free lesson show it). */
  networkPolicy: id(0x2201),
  /** A draft whose Russian and English are unfinished. */
  draft: id(0x2202),
  /** Waits for review; nothing of it is published. */
  submitted: id(0x2203),
} as const;

/** The course with a visual lesson (`/learn/tarmoq-xavfsizligi/…`). */
export const VISUAL_COURSE = "tarmoq-xavfsizligi";
export const VISUAL_LESSON = { id: id(0x2210), slug: "network-policy-vizual" } as const;
/** The course's second lesson: a visual lesson in Uzbek and Russian only, without a lab. */
export const SECOND_LESSON = { id: id(0x2211), slug: "rbac-vizual" } as const;
/** Published, but only the course's learners may read it (the public route answers 404). */
export const COURSE_ONLY_VISUAL = "rbac-kirish";

/** The lab templates the fixture knows (labs-admin.ts has the same ids). */
const LAB_TITLES: Record<string, string> = {
  "netpol-default-deny": "NetworkPolicy: default-deny",
  "pss-fix-privileged": "Privileged podni tuzating",
};

/** The draft sample: step 2 has no Russian title, and nothing of step 3 is in English. */
function unfinished(): Data {
  const data = structuredClone(NETWORK_POLICY);
  data.title = { uz: "Pod xavfsizligi: kirish", ru: "Безопасность подов: введение" };
  delete data.labTemplate;
  const second = data.steps[1];
  const third = data.steps[2];
  if (second) delete second.title.ru;
  if (third) {
    delete third.title.en;
    delete third.description.en;
    delete third.text.en;
  }
  return data;
}

/** A second complete lesson, for the review list and the course-only reader route. */
function renamed(title: Schemas["Localized"]): Data {
  return { ...structuredClone(NETWORK_POLICY), title };
}

const languagesOf = (data: Data): Schemas["VisualLanguages"] => {
  const of = (language: Language) => {
    const missing = missingTexts(asData(data), language).slice(0, 50);
    return { present: missing.length === 0, missing };
  };
  return { uz: of("uz"), ru: of("ru"), en: of("en") };
};

const revision = (
  data: Data,
  state: Schemas["VisualRevisionState"],
  number: number | null,
  at = AT,
): Revision => ({
  id: randomUUID(),
  state,
  number,
  data,
  languages: languagesOf(data),
  createdAt: at,
  createdBy: ADMIN,
  updatedAt: at,
  updatedBy: ADMIN,
  publishedAt: state === "published" || state === "superseded" ? at : null,
  publishedBy: state === "published" || state === "superseded" ? ADMIN : null,
  submittedAt: state === "submitted" ? at : null,
  submittedBy: state === "submitted" ? ADMIN : null,
  returnedAt: null,
  reviewNote: null,
});

type Stored = {
  id: string;
  slug: string;
  createdAt: string;
  /** How many lessons of courses show it. */
  lessons: number;
  working: Revision | null;
  /** Published revisions, the newest (the live one) last. */
  revisions: Revision[];
};

const stateOf = perUser((): { visuals: Stored[]; clock: number } => ({
  clock: 0,
  visuals: [
    {
      id: VISUAL.networkPolicy,
      slug: "network-policy",
      createdAt: AT,
      lessons: 2,
      working: null,
      revisions: [revision(NETWORK_POLICY, "published", 1)],
    },
    {
      id: VISUAL.draft,
      slug: "pod-xavfsizligi-kirish",
      createdAt: AT,
      lessons: 0,
      working: revision(unfinished(), "draft", null, "2026-12-22T10:00:00Z"),
      revisions: [],
    },
    {
      id: VISUAL.submitted,
      slug: "service-trafigi",
      createdAt: AT,
      lessons: 0,
      working: revision(
        renamed({
          uz: "Service'dan podgacha",
          ru: "От Service до пода",
          en: "From a Service to a pod",
        }),
        "submitted",
        null,
        "2026-12-23T08:30:00Z",
      ),
      revisions: [],
    },
  ],
}));
type State = ReturnType<typeof stateOf>;

/** A time later than every earlier one of this user, so `updatedAt` always changes. */
function now(state: State): string {
  state.clock += 1;
  return new Date(Date.parse("2026-12-24T09:00:00Z") + state.clock * 1000).toISOString();
}

const live = (visual: Stored) => visual.revisions.findLast((r) => r.state === "published") ?? null;

const detail = (visual: Stored): Detail => ({
  id: visual.id,
  slug: visual.slug,
  createdAt: visual.createdAt,
  working: visual.working,
  published: live(visual),
  revisions: visual.revisions
    .map((r) => ({
      id: r.id,
      number: r.number ?? 0,
      state: r.state,
      publishedAt: r.publishedAt ?? AT,
      publishedBy: r.publishedBy,
    }))
    .reverse(),
});

const summary = (visual: Stored): Schemas["VisualSummary"] => {
  const shown = visual.working ?? live(visual);
  const published = live(visual);
  return {
    id: visual.id,
    slug: visual.slug,
    title: shown?.data.title.uz ?? null,
    working: visual.working?.state ?? null,
    languages: shown
      ? {
          uz: shown.languages.uz.present,
          ru: shown.languages.ru.present,
          en: shown.languages.en.present,
        }
      : null,
    lessons: visual.lessons,
    publishedAt: published?.publishedAt ?? null,
    publishedNumber: published?.number ?? null,
    updatedAt: shown?.updatedAt ?? null,
  };
};

// ---- The check of a saved document -----------------------------------------------------------

const SLUG = /^[a-z][a-z0-9-]{1,59}$/;

type Problem = Schemas["VisualProblem"];

/**
 * What core-api refuses, as far as the tests need it: the rules a schema cannot state (the
 * package's `checkRules`) and, of the schema, the texts that must exist in Uzbek, the number of
 * steps and the size of the grid. `field` is a JSON pointer into the request body (`/data/…`).
 */
function problemsOf(data: Data): Problem[] {
  const problems: Problem[] = [];
  const refuse = (field: string, code: string) =>
    problems.push({ field: `/data${field}`, code, message: `${code}: ${field}` });
  const text = (value: { uz?: string | null } | null | undefined, field: string, max = 200) => {
    if (!value) return;
    if (!value.uz || value.uz.trim() === "") refuse(`${field}/uz`, "required");
    else if (value.uz.length > max) refuse(`${field}/uz`, "length");
  };
  // The format has no null: what is empty is absent (core-api answers "wrong type" for a null).
  const noNulls = (value: unknown, field: string) => {
    if (value === null) refuse(field, "type");
    else if (Array.isArray(value)) value.forEach((item, i) => noNulls(item, `${field}/${i}`));
    else if (typeof value === "object") {
      for (const [key, held] of Object.entries(value)) noNulls(held, `${field}/${key}`);
    }
  };
  noNulls(data, "");
  text(data.title, "/title");
  text(data.summary, "/summary", 600);
  if (!Number.isInteger(data.duration) || data.duration < 1 || data.duration > 240) {
    refuse("/duration", "range");
  }
  if (![1, 2, 3].includes(data.level)) refuse("/level", "range");
  const { cols, rows } = data.scene.grid;
  if (cols < 4 || cols > 24) refuse("/scene/grid/cols", "range");
  if (rows < 4 || rows > 24) refuse("/scene/grid/rows", "range");
  if (data.scene.nodes.length === 0) refuse("/scene/nodes", "length");
  data.scene.nodes.forEach((node, i) => text(node.label, `/scene/nodes/${i}/label`));
  (data.scene.groups ?? []).forEach((group, i) => text(group.label, `/scene/groups/${i}/label`));
  if (data.steps.length < 2 || data.steps.length > 20) refuse("/steps", "length");
  data.steps.forEach((step, i) => {
    text(step.title, `/steps/${i}/title`);
    text(step.description, `/steps/${i}/description`, 600);
    if (!step.text.uz || step.text.uz.length === 0) refuse(`/steps/${i}/text/uz`, "required");
  });
  (data.sources ?? []).forEach((source, i) => {
    if (!/^https:\/\/[^\s/]+(\/\S*)?$/.test(source.url)) refuse(`/sources/${i}/url`, "format");
  });
  // A broken document may not survive the rule check: the first stage that fails answers.
  if (problems.length > 0) return problems;
  for (const problem of checkRules(asData(data))) refuse(problem.field, problem.code);
  return problems;
}

function invalid(problems: Problem[]): Fail {
  const fail = new Fail(422, "validation");
  fail.problem.errors = problems;
  return fail;
}

/** The document as core-api stores it: plain texts trimmed. */
function checked(data: Data): Data {
  const problems = problemsOf(data);
  if (problems.length > 0) throw invalid(problems);
  return structuredClone(data);
}

/** Submit and publish check the lab against the lab templates (backend D-252). */
function labExists(data: Data) {
  if (data.labTemplate && !LAB_TITLES[data.labTemplate]) {
    throw invalid([{ field: "/data/labTemplate", code: "reference", message: "no such lab" }]);
  }
}

/**
 * The visual lessons of a teacher, for the teacher's home and lesson texts (api/teach.ts). The
 * fixture keeps one list per person: for a teacher it is the list of their own.
 */
export const visualSummaries = (user: string): Schemas["VisualSummary"][] =>
  [...stateOf(user).visuals].sort((a, b) => a.slug.localeCompare(b.slug)).map(summary);

// ---- Readers -----------------------------------------------------------------------------------

/** What readers may open, by slug; `public` says whether a public text shows it. */
const PUBLISHED: Record<string, { data: Data; public: boolean; at: string }> = {
  "network-policy": { data: NETWORK_POLICY, public: true, at: AT },
  [COURSE_ONLY_VISUAL]: {
    data: (() => {
      // Uzbek and Russian only: an English reader gets the whole lesson in Uzbek.
      const data = renamed({ uz: "RBAC: kirish", ru: "RBAC: введение" });
      data.labTemplate = null;
      return data;
    })(),
    public: false,
    at: AT,
  },
};

function answer(slug: string, call: Call): Schemas["PublicVisualLesson"] {
  const entry = PUBLISHED[slug];
  if (!entry) throw notFound();
  const { data } = entry;
  const lesson = resolveLesson(slug, asData(data), call.locale, {
    labTitle: data.labTemplate ? LAB_TITLES[data.labTemplate] : null,
  });
  return { ...lesson, publishedAt: entry.at } as Schemas["PublicVisualLesson"];
}

// ---- The course with a visual lesson -----------------------------------------------------------

const learnerOf = perUser(() => ({ done: new Set<string>(), completions: 0 }));

/** For the tests (`/e2e/visual`): how often a user's visual lesson was reported complete. */
export const visualCalls = (user: string) => ({ completions: learnerOf(user).completions });

const OUTLINE: Schemas["LessonOutline"][] = [
  {
    id: VISUAL_LESSON.id,
    slug: VISUAL_LESSON.slug,
    kind: "visual",
    title: "NetworkPolicy qanday ishlaydi",
    ...UZBEK,
  },
  {
    id: SECOND_LESSON.id,
    slug: SECOND_LESSON.slug,
    kind: "visual",
    title: "RBAC: kirish",
    ...UZBEK,
  },
];
const MODULE = { id: id(0x2220), title: "1. Tarmoq siyosati" };

const inVisualCourse = (params: Record<string, string>) => params.slug === VISUAL_COURSE;
const isVisualCourseLesson = (params: Record<string, string>) =>
  OUTLINE.some((lesson) => lesson.id === params.id);

/**
 * For the tests (`POST /e2e/visual`): somebody else saves a user's working copy, with a title of
 * their own, so the editor that still has the older copy is refused (`stale-draft`).
 */
export function visualControl(user: string, body: { touch?: unknown; title?: unknown }) {
  const state = stateOf(user);
  const item = state.visuals.find((visual) => visual.id === body.touch);
  if (!item?.working) throw notFound();
  const data = structuredClone(item.working.data);
  if (typeof body.title === "string") data.title = { ...data.title, uz: body.title };
  item.working = { ...item.working, data, updatedAt: now(state) };
  return { updatedAt: item.working.updatedAt };
}

/** A path parameter of the route that runs. */
const param = (call: Call, name: string): string => call.params[name] ?? "";

export function visual({ get, post, put, delete: remove }: ReturnType<typeof router>) {
  const mine = (call: Call) => stateOf(signedIn(call));
  const find = (call: Call): Stored => {
    const found = mine(call).visuals.find((item) => item.id === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  const working = (visual: Stored): Revision => {
    if (!visual.working) throw new Fail(409, "no-draft");
    return visual.working;
  };

  // ---- Administrator ---------------------------------------------------------------------------

  get("/api/v1/admin/visual-lessons", (call) =>
    [...mine(call).visuals].sort((a, b) => a.slug.localeCompare(b.slug)).map(summary),
  );
  get("/api/v1/admin/visual-lessons/review", (call) =>
    mine(call).visuals.flatMap((item) =>
      item.working?.state === "submitted"
        ? [
            {
              id: item.id,
              slug: item.slug,
              revision: item.working.id,
              title: item.working.data.title.uz,
              first: live(item) === null,
              submittedAt: item.working.submittedAt ?? AT,
              submittedBy: item.working.submittedBy,
            },
          ]
        : [],
    ),
  );
  get("/api/v1/admin/visual-lessons/schema", (call) => {
    signedIn(call);
    // The real document is api/visual-lesson.schema.json; the editor does not read it.
    return {};
  });
  post("/api/v1/admin/visual-lessons/validate", (call) => {
    signedIn(call);
    const { data } = call.body as { data: Data };
    const errors = problemsOf(data);
    return { valid: errors.length === 0, errors, languages: languagesOf(data) };
  });
  post("/api/v1/admin/visual-lessons", (call) => {
    const state = mine(call);
    const body = call.body as Schemas["NewVisual"];
    if (!SLUG.test(body.slug)) {
      throw invalid([{ field: "/slug", code: "format", message: "slug" }]);
    }
    if (state.visuals.some((item) => item.slug === body.slug)) throw new Fail(409, "slug-taken");
    const at = now(state);
    const created: Stored = {
      id: randomUUID(),
      slug: body.slug,
      createdAt: at,
      lessons: 0,
      working: body.data ? revision(checked(body.data), "draft", null, at) : null,
      revisions: [],
    };
    state.visuals.push(created);
    return detail(created);
  });
  post("/api/v1/admin/visual-lessons/import", (call) => {
    const state = mine(call);
    const { source } = call.body as Schemas["VisualImport"];
    let file: { slug?: unknown; data?: unknown };
    try {
      file = load(source) as typeof file;
    } catch {
      throw invalid([{ field: "/source", code: "format", message: "not YAML or JSON" }]);
    }
    if (!file || typeof file.slug !== "string" || !SLUG.test(file.slug) || !file.data) {
      throw invalid([{ field: "/source", code: "format", message: "slug and data are needed" }]);
    }
    const data = checked(file.data as Data);
    const at = now(state);
    let target = state.visuals.find((item) => item.slug === file.slug);
    if (!target) {
      target = {
        id: randomUUID(),
        slug: file.slug,
        createdAt: at,
        lessons: 0,
        working: null,
        revisions: [],
      };
      state.visuals.push(target);
    }
    // An import always leaves a draft (backend D-252).
    target.working = revision(data, "draft", null, at);
    return detail(target);
  });
  get("/api/v1/admin/visual-lessons/{id}", (call) => detail(find(call)));
  put("/api/v1/admin/visual-lessons/{id}/draft", (call) => {
    const state = mine(call);
    const item = find(call);
    const body = call.body as Schemas["VisualDraft"];
    // Someone else saved, discarded or published since the editor loaded the working copy.
    if ((body.baseUpdatedAt ?? null) !== (item.working?.updatedAt ?? null)) {
      throw new Fail(409, "stale-draft");
    }
    const data = checked(body.data);
    const at = now(state);
    item.working = item.working
      ? {
          ...item.working,
          data,
          languages: languagesOf(data),
          updatedAt: at,
          // An administrator edits a submitted copy and it stays submitted (backend D-252).
        }
      : revision(data, "draft", null, at);
    return item.working;
  });
  remove("/api/v1/admin/visual-lessons/{id}/draft", (call) => {
    const item = find(call);
    working(item);
    item.working = null;
  });
  post("/api/v1/admin/visual-lessons/{id}/submit", (call) => {
    const state = mine(call);
    const item = find(call);
    const copy = working(item);
    if (copy.state === "submitted") throw new Fail(409, "submitted");
    labExists(copy.data);
    const at = now(state);
    item.working = {
      ...copy,
      state: "submitted",
      submittedAt: at,
      submittedBy: ADMIN,
      reviewNote: null,
      updatedAt: at,
    };
    return item.working;
  });
  post("/api/v1/admin/visual-lessons/{id}/return", (call) => {
    const state = mine(call);
    const item = find(call);
    const copy = working(item);
    if (copy.state !== "submitted") throw new Fail(409, "not-submitted");
    const note = ((call.body as Schemas["VisualReturn"]).note ?? "").trim();
    if (note === "" || note.length > 1000) {
      throw invalid([{ field: "/note", code: "length", message: "note" }]);
    }
    const at = now(state);
    item.working = { ...copy, state: "draft", reviewNote: note, returnedAt: at, updatedAt: at };
    return item.working;
  });
  post("/api/v1/admin/visual-lessons/{id}/publish", (call) => {
    const state = mine(call);
    const item = find(call);
    const copy = working(item);
    labExists(copy.data);
    const at = now(state);
    for (const old of item.revisions) if (old.state === "published") old.state = "superseded";
    const published: Revision = {
      ...copy,
      state: "published",
      number: item.revisions.length + 1,
      publishedAt: at,
      publishedBy: ADMIN,
      reviewNote: null,
      updatedAt: at,
    };
    item.revisions.push(published);
    item.working = null;
    return published;
  });
  get("/api/v1/admin/visual-lessons/{id}/revisions/{revision}", (call) => {
    const item = find(call);
    const found = [item.working, ...item.revisions].find((r) => r?.id === call.params.revision);
    if (!found) throw notFound();
    return found;
  });
  post("/api/v1/admin/visual-lessons/{id}/revisions/{revision}/restore", (call) => {
    const state = mine(call);
    const item = find(call);
    const old = item.revisions.find((r) => r.id === call.params.revision);
    if (!old) throw notFound();
    // A restore always leaves a draft (backend D-252).
    item.working = revision(structuredClone(old.data), "draft", null, now(state));
    return item.working;
  });
  get("/api/v1/admin/visual-lessons/{id}/export", (call) => {
    const item = find(call);
    const shown = item.working ?? live(item);
    if (!shown) throw new Fail(409, "no-draft");
    const format = call.query.get("format") === "json" ? "json" : "yaml";
    const file = { slug: item.slug, data: shown.data };
    return {
      slug: item.slug,
      format,
      source:
        format === "json"
          ? `${JSON.stringify(file, null, 2)}\n`
          : dump(file, { lineWidth: -1, noRefs: true }),
    };
  });

  // ---- Teacher (step 21): their own visual lessons, without publishing, returning, importing ---

  /** The caller's list; 403 without the `teacher` role, administrators too (backend D-255). */
  const teachers = (call: Call) => {
    if (!rolesOf(signedIn(call)).includes("teacher")) throw new Fail(403, "forbidden");
    return mine(call);
  };
  /** One of the caller's visual lessons; somebody else's, or none, is 404. */
  const own = (call: Call): Stored => {
    teachers(call);
    return find(call);
  };
  /** A copy that waits for review cannot be changed until an administrator returns it. */
  const open = (item: Stored) => {
    if (item.working?.state === "submitted") throw new Fail(409, "submitted");
  };

  get("/api/v1/teach/visual-lessons", (call) =>
    [...teachers(call).visuals].sort((a, b) => a.slug.localeCompare(b.slug)).map(summary),
  );
  get("/api/v1/teach/visual-lessons/schema", (call) => {
    teachers(call);
    return {};
  });
  post("/api/v1/teach/visual-lessons/validate", (call) => {
    teachers(call);
    const { data } = call.body as { data: Data };
    const errors = problemsOf(data);
    return { valid: errors.length === 0, errors, languages: languagesOf(data) };
  });
  post("/api/v1/teach/visual-lessons", (call) => {
    const state = teachers(call);
    const body = call.body as Schemas["NewVisual"];
    if (!SLUG.test(body.slug)) {
      throw invalid([{ field: "/slug", code: "format", message: "slug" }]);
    }
    if (state.visuals.some((item) => item.slug === body.slug)) throw new Fail(409, "slug-taken");
    const at = now(state);
    const created: Stored = {
      id: randomUUID(),
      slug: body.slug,
      createdAt: at,
      lessons: 0,
      working: body.data ? revision(checked(body.data), "draft", null, at) : null,
      revisions: [],
    };
    state.visuals.push(created);
    return detail(created);
  });
  get("/api/v1/teach/visual-lessons/{id}", (call) => detail(own(call)));
  put("/api/v1/teach/visual-lessons/{id}/draft", (call) => {
    const item = own(call);
    const state = mine(call);
    const body = call.body as Schemas["VisualDraft"];
    open(item);
    if ((body.baseUpdatedAt ?? null) !== (item.working?.updatedAt ?? null)) {
      throw new Fail(409, "stale-draft");
    }
    const data = checked(body.data);
    const at = now(state);
    item.working = item.working
      ? { ...item.working, data, languages: languagesOf(data), updatedAt: at }
      : revision(data, "draft", null, at);
    return item.working;
  });
  remove("/api/v1/teach/visual-lessons/{id}/draft", (call) => {
    const item = own(call);
    working(item);
    open(item);
    item.working = null;
  });
  post("/api/v1/teach/visual-lessons/{id}/submit", (call) => {
    const item = own(call);
    const state = mine(call);
    const copy = working(item);
    open(item);
    labExists(copy.data);
    const at = now(state);
    item.working = {
      ...copy,
      state: "submitted",
      submittedAt: at,
      submittedBy: ADMIN,
      reviewNote: null,
      updatedAt: at,
    };
    return item.working;
  });
  get("/api/v1/teach/visual-lessons/{id}/revisions/{revision}", (call) => {
    const item = own(call);
    const found = [item.working, ...item.revisions].find((r) => r?.id === call.params.revision);
    if (!found) throw notFound();
    return found;
  });
  post("/api/v1/teach/visual-lessons/{id}/revisions/{revision}/restore", (call) => {
    const item = own(call);
    const state = mine(call);
    const old = item.revisions.find((r) => r.id === call.params.revision);
    if (!old) throw notFound();
    open(item);
    item.working = revision(structuredClone(old.data), "draft", null, now(state));
    return item.working;
  });
  get("/api/v1/teach/visual-lessons/{id}/export", (call) => {
    const item = own(call);
    const shown = item.working ?? live(item);
    if (!shown) throw new Fail(409, "no-draft");
    const format = call.query.get("format") === "json" ? "json" : "yaml";
    const file = { slug: item.slug, data: shown.data };
    return {
      slug: item.slug,
      format,
      source:
        format === "json"
          ? `${JSON.stringify(file, null, 2)}\n`
          : dump(file, { lineWidth: -1, noRefs: true }),
    };
  });

  // ---- Readers ---------------------------------------------------------------------------------

  get("/api/v1/visual-lessons/{slug}", (call) => {
    // Only a visual lesson that a public text shows (backend D-254).
    if (!PUBLISHED[param(call, "slug")]?.public) throw notFound();
    return answer(param(call, "slug"), call);
  });
  get("/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}/visuals/{visual_slug}", (call) => {
    signedIn(call);
    return answer(param(call, "visual_slug"), call);
  });
  get("/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}/visual", (call) => {
    signedIn(call);
    if (call.params.slug !== VISUAL_COURSE) throw notFound();
    if (call.params.lesson_slug === VISUAL_LESSON.slug) return answer("network-policy", call);
    if (call.params.lesson_slug === SECOND_LESSON.slug) return answer(COURSE_ONLY_VISUAL, call);
    throw notFound();
  });

  // ---- The course with a visual lesson (registered before the general learner routes) ----------

  const item = (call: Call, lesson: Schemas["LessonOutline"]): Schemas["LearnItem"] => ({
    ...lesson,
    done: learnerOf(signedIn(call)).done.has(lesson.id),
    pending: false,
  });
  get(
    "/api/v1/me/learning/courses/{slug}",
    (call) => {
      const items = OUTLINE.map((lesson) => item(call, lesson));
      const progress = Math.round((items.filter((i) => i.done).length / items.length) * 100);
      return {
        slug: VISUAL_COURSE,
        code: "NET-110",
        title: "Tarmoq xavfsizligi",
        ...UZBEK,
        progress,
        remainingSeconds: 0,
        modules: [{ ...MODULE, ...UZBEK, items, progress, started: progress > 0 }],
      };
    },
    inVisualCourse,
  );
  get(
    "/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}",
    (call) => {
      const index = OUTLINE.findIndex((lesson) => lesson.slug === call.params.lesson_slug);
      const lesson = OUTLINE[index];
      if (!lesson) throw notFound();
      const neighbour = (other: Schemas["LessonOutline"] | undefined) =>
        other ? item(call, other) : null;
      return {
        lesson: item(call, lesson),
        module: { ...MODULE, ...UZBEK },
        previous: neighbour(OUTLINE[index - 1]),
        next: neighbour(OUTLINE[index + 1]),
        positionSeconds: 0,
        playback: null,
        ...UZBEK,
        summary: "",
        content: [],
        goals: [],
        prerequisitesText: [],
        prerequisites: [],
        level: 2,
        sources: [],
        relatedLabs: [],
        toolVersions: [],
        blocks: [],
        visual: {
          slug: lesson.id === VISUAL_LESSON.id ? "network-policy" : COURSE_ONLY_VISUAL,
        },
      };
    },
    inVisualCourse,
  );
  put(
    "/api/v1/lessons/{id}/progress",
    (call) => {
      const state = learnerOf(signedIn(call));
      const { status } = call.body as Schemas["ProgressRequest"];
      const lessonId = param(call, "id");
      if (status === "completed") {
        state.done.add(lessonId);
        if (lessonId === VISUAL_LESSON.id) state.completions += 1;
      }
      return {
        lessonId,
        status,
        // The report of the last step is the proof, as for a text lesson (backend D-253).
        verified: true,
        positionSeconds: 0,
        secondsWatched: 0,
        completedAt: status === "completed" ? new Date().toISOString() : null,
      };
    },
    isVisualCourseLesson,
  );
}

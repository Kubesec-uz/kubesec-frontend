import { EventEmitter } from "node:events";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Paths, Schemas } from "@kubesec/api-client";
import { lessons } from "./course.ts";
import { Fail, id, notFound, signedIn, type Call, type router } from "./http.ts";

/**
 * The labs API (step 13 contract): lesson labs, playgrounds, sessions with their event stream,
 * check runs and terminal tickets. Sessions move as the orchestrator and the checker would move
 * them, on timers; tests drive the rest with `POST /e2e/labs?user=…` (see `control`), so every
 * state is reachable. Names decide a few answers, as elsewhere in the fixture: "yangi…" has no
 * confirmed e-mail (403), "band…" waits in the queue, "navbat…" finds the queue full (503),
 * "tugagan…" has used up the day's minutes (429), "pro…" has the pro plan. Refusals carry
 * core-api's codes (backend D-165).
 */

type Session = Schemas["LabSession"];

/** A refusal with its lab code, as core-api answers it. */
const refuse = (status: number, code: Schemas["LabProblemCode"]) => new Fail(status, code);
type Run = Schemas["CheckRun"];
type Kind = Schemas["EnvironmentKind"];

type Check = {
  id: string;
  title: string;
  points: number;
  /** `answer`: the input's label; the right value is `ANSWER`. Other checks pass once solved. */
  prompt?: string;
  fail: string;
};

export type Template = {
  id: string;
  version: number;
  title: string;
  description: string;
  kind: Kind;
  plan: Schemas["Plan"];
  ttlMinutes: number;
  extendMinutes: number;
  maxExtends: number;
  passPoints: number;
  tasks: { id: string; text: string; checks: Check[] }[];
  hints: string[];
  playground: boolean;
  category: string | null;
};

/** The value the lab's answer check expects (a seed in the real lab). */
export const ANSWER = "ERR-7Q2KD";
export const LAB_TEMPLATE = "pss-fix-privileged";
/** The lab lesson with a published lab; the course's other lab lessons have none yet. */
export const LAB_LESSON = lessons.find(({ slug }) => slug === "pod-security-03")?.id ?? "";

const playground = (
  templateId: string,
  title: string,
  description: string,
  kind: Kind,
  category: string,
  plan: Schemas["Plan"] = "free",
): Template => ({
  id: templateId,
  version: 1,
  title,
  description,
  kind,
  plan,
  ttlMinutes: 60,
  extendMinutes: 15,
  maxExtends: 2,
  passPoints: 0,
  tasks: [],
  hints: [],
  playground: true,
  category,
});

export const templates: Template[] = [
  {
    id: LAB_TEMPLATE,
    version: 2,
    title: "Privileged podni tuzating",
    description:
      "team-a namespaceʼida Pod Security baseline yoqilgan, lekin «debug» podi privileged. Uni tuzating va ishga tushiring.",
    kind: "k8s",
    plan: "free",
    ttlMinutes: 45,
    extendMinutes: 15,
    maxExtends: 2,
    passPoints: 80,
    tasks: [
      {
        id: "t1",
        text: "Hodisalardan (events) debug podi nega rad etilganini toping va xato IDʼsini yozing.",
        checks: [
          {
            id: "found-cause",
            title: "Xato ID topildi",
            points: 20,
            prompt: "Xato ID",
            fail: "Kiritilgan ID mos kelmadi. Namespace hodisalarini qayta koʻring.",
          },
        ],
      },
      {
        id: "t2",
        text: "«debug» podini privilegedʼsiz qayta yarating va Running holatiga keltiring.",
        checks: [
          {
            id: "privileged-rejected",
            title: "Privileged pod rad etiladi",
            points: 40,
            fail: "Privileged pod hali ham yaratilishi mumkin.",
          },
          {
            id: "debug-running",
            title: "debug podi ishlayapti",
            points: 40,
            fail: "debug podi Running holatida emas.",
          },
        ],
      },
    ],
    hints: ["kubectl get events -n team-a", "securityContext.privileged: false"],
    playground: false,
    category: null,
  },
  playground(
    "k8s-playground",
    "Kubernetes 1 node",
    "Mashq uchun yengil klaster",
    "k8s",
    "Kubernetes",
  ),
  playground(
    "ubuntu-server",
    "Ubuntu server",
    "systemd va journald bilan toʻliq virtual mashina",
    "linux",
    "Linux",
  ),
  playground(
    "falco-runtime",
    "Falco runtime",
    "Falco va audit log yoqilgan klaster",
    "k8s",
    "Xavfsizlik",
    "pro",
  ),
];

/** The limits and the kill switch (the admin fixture changes them). */
export const labSettings: Schemas["LabSettings"] = {
  maxActivePerUser: 1,
  dailyMinutesPerUser: 90,
  checkRunsPerMinute: 6,
  maxQueue: 20,
  paused: false,
  terminalIdleSeconds: 900,
  terminalsPerUser: 2,
};

type Entry = {
  user: string;
  template: Template;
  session: Session;
  runs: Run[];
  solved: boolean;
  timer?: ReturnType<typeof setInterval>;
};

const entries = new Map<string, Entry>();
const events = new EventEmitter();
events.setMaxListeners(0);
let serial = 0x9000;
let tickets = 0;

const LIVE: Schemas["SessionState"][] = [
  "queued",
  "provisioning",
  "ready",
  "checking",
  "passed",
  "failed",
];
const USABLE: Schemas["SessionState"][] = ["ready", "checking", "passed", "failed"];
const STEPS: Schemas["ProvisioningStepKey"][] = ["environment", "network", "setup", "terminal"];
const MINUTE = 60_000;
const PASSED_GRACE_MINUTES = 10;

export const isLive = (session: Session) => LIVE.includes(session.state);
export const allSessions = () => [...entries.values()];

const checksOf = (template: Template) => template.tasks.flatMap((task) => task.checks);
const maxPoints = (template: Template) =>
  checksOf(template).reduce((sum, check) => sum + check.points, 0);

function newSession(template: Template, purpose: Schemas["SessionPurpose"]): Session {
  return {
    id: id(++serial),
    templateId: template.id,
    templateVersion: template.version,
    title: template.title,
    description: template.description,
    kind: template.kind,
    purpose,
    lessonId: purpose === "lesson" ? LAB_LESSON : null,
    state: "provisioning",
    simulated: false,
    queuedAt: new Date().toISOString(),
    readyAt: null,
    expiresAt: null,
    endedAt: null,
    endReason: null,
    errorCode: null,
    extendMinutes: template.extendMinutes,
    extendsLeft: template.maxExtends,
    hints: template.hints,
    maxPoints: maxPoints(template),
    passPoints: template.passPoints,
    points: 0,
    passed: false,
    lastCheck: null,
    provisioning: STEPS.map((key) => ({ key, state: "pending" })),
    queuePosition: null,
    queueEtaMinutes: null,
    tasks: template.tasks.map((task) => ({
      id: task.id,
      text: task.text,
      checks: task.checks.map((check) => ({
        id: check.id,
        title: check.title,
        points: check.points,
        prompt: check.prompt ?? null,
        status: "pending",
        message: null,
      })),
    })),
  };
}

/** Sends the whole session to the open event streams, as core-api does after a nudge. */
function publish(
  entry: Entry,
  kind: Schemas["LabEventKind"],
  extra: Partial<Schemas["LabEvent"]> = {},
) {
  const event: Schemas["LabEvent"] = {
    kind,
    session: structuredClone(entry.session),
    checkRun: null,
    minutesLeft: null,
    ...extra,
  };
  events.emit(entry.session.id, event);
}

function stopTimer(entry: Entry) {
  clearInterval(entry.timer);
  entry.timer = undefined;
}

function becomeReady(entry: Entry) {
  const { session } = entry;
  const now = Date.now();
  session.state = "ready";
  session.readyAt = new Date(now).toISOString();
  session.expiresAt = new Date(now + entry.template.ttlMinutes * MINUTE).toISOString();
  session.provisioning = STEPS.map((key) => ({ key, state: "done" }));
  publish(entry, "state");
}

/** The orchestrator: one step every 300 ms, then `ready`. `hold` stops at the second step. */
function provision(entry: Entry, hold = false) {
  stopTimer(entry);
  const { session } = entry;
  session.state = "provisioning";
  session.queuePosition = null;
  session.queueEtaMinutes = null;
  session.provisioning = STEPS.map((key, i) => ({ key, state: i === 0 ? "active" : "pending" }));
  publish(entry, "state");
  if (hold) {
    session.provisioning[0] = { key: "environment", state: "done" };
    session.provisioning[1] = { key: "network", state: "active" };
    publish(entry, "provisioning");
    return;
  }
  let step = 0;
  entry.timer = setInterval(() => {
    session.provisioning[step] = { key: STEPS[step]!, state: "done" };
    step += 1;
    if (step === STEPS.length) {
      stopTimer(entry);
      becomeReady(entry);
      return;
    }
    session.provisioning[step] = { key: STEPS[step]!, state: "active" };
    publish(entry, "provisioning");
  }, 300);
}

export function endSession(entry: Entry, reason: Schemas["EndReason"]) {
  stopTimer(entry);
  const { session } = entry;
  session.state = reason === "expired" ? "expired" : "stopped";
  session.endReason = reason;
  session.endedAt = new Date().toISOString();
  session.queuePosition = null;
  publish(entry, "ended");
}

/** The checker: one check every 250 ms in template order, then the run's verdict. */
function runChecks(entry: Entry, answers: Record<string, string>): Run {
  const { session, template } = entry;
  const run: Run = {
    id: id(++serial),
    sessionId: session.id,
    state: "running",
    requestedAt: new Date().toISOString(),
    finishedAt: null,
    points: 0,
    maxPoints: session.maxPoints,
    passed: false,
    results: [],
  };
  entry.runs.unshift(run);
  session.state = "checking";
  publish(entry, "state", { checkRun: structuredClone(run) });
  const checks = checksOf(template);
  entry.timer = setInterval(() => {
    const check = checks[run.results.length]!;
    const answer = answers[check.id]?.trim();
    const passed = check.prompt ? answer?.toLowerCase() === ANSWER.toLowerCase() : entry.solved;
    const message = passed
      ? ""
      : check.prompt && !answer
        ? `«${check.prompt}» maydoniga javob yozing.`
        : check.fail;
    run.results.push({
      checkId: check.id,
      status: passed ? "passed" : "failed",
      points: passed ? check.points : 0,
      maxPoints: check.points,
      message,
      durationMs: 240,
    });
    run.points += passed ? check.points : 0;
    for (const task of session.tasks)
      for (const item of task.checks)
        if (item.id === check.id) {
          item.status = passed ? "passed" : "failed";
          item.message = passed ? null : message;
        }
    if (run.results.length < checks.length) {
      publish(entry, "check_progress", { checkRun: structuredClone(run) });
      return;
    }
    stopTimer(entry);
    run.state = "done";
    run.finishedAt = new Date().toISOString();
    run.passed = run.points >= session.passPoints;
    session.points = Math.max(session.points, run.points);
    session.lastCheck = structuredClone(run);
    if (run.passed) {
      session.state = "passed";
      session.passed = true;
      const grace = Date.now() + PASSED_GRACE_MINUTES * MINUTE;
      const expires = session.expiresAt ? Date.parse(session.expiresAt) : grace;
      session.expiresAt = new Date(Math.min(expires, grace)).toISOString();
    } else {
      session.state = "failed";
    }
    publish(entry, "check_done", { checkRun: structuredClone(run) });
  }, 250);
  return run;
}

/** A session of the caller; another's is 404, as in core-api. */
function mine(call: Call): Entry {
  const user = signedIn(call);
  const entry = entries.get(call.params.id ?? "");
  if (!entry || entry.user !== user) throw notFound();
  return entry;
}

const liveOf = (user: string) =>
  [...entries.values()].find((entry) => entry.user === user && isLive(entry.session));

/** Starts a session as core-api would (lesson labs, playgrounds and admins' test runs). */
export function start(
  user: string,
  template: Template,
  purpose: Schemas["SessionPurpose"],
): Session {
  if (purpose !== "test_run" && user.startsWith("yangi")) throw new Fail(403, "email-unverified");
  if (labSettings.paused) throw refuse(503, "lab-paused");
  if (purpose !== "test_run" && template.plan === "pro" && !user.startsWith("pro"))
    throw new Fail(402, "plan-required");
  if (liveOf(user)) throw refuse(409, "lab-active-exists");
  if (purpose !== "test_run" && user.startsWith("tugagan")) throw refuse(429, "lab-daily-limit");
  if (user.startsWith("navbat")) throw refuse(503, "lab-queue-full");
  const entry: Entry = {
    user,
    template,
    session: newSession(template, purpose),
    runs: [],
    solved: false,
  };
  entries.set(entry.session.id, entry);
  if (user.startsWith("band")) {
    entry.session.state = "queued";
    entry.session.queuePosition = 2;
    entry.session.queueEtaMinutes = 6;
  } else {
    provision(entry);
  }
  return structuredClone(entry.session);
}

const card = (user: string, template: Template): Schemas["LabCard"] => {
  const own = [...entries.values()].filter(
    (entry) => entry.user === user && entry.session.purpose === "lesson",
  );
  const session = own.find((entry) => isLive(entry.session))?.session ?? null;
  return {
    templateId: template.id,
    templateVersion: template.version,
    title: template.title,
    description: template.description,
    kind: template.kind,
    plan: template.plan,
    maxPoints: maxPoints(template),
    passPoints: template.passPoints,
    ttlMinutes: template.ttlMinutes,
    passed: own.some((entry) => entry.session.passed),
    session: session ? structuredClone(session) : null,
    tasks: newSession(template, "lesson").tasks,
  };
};

export function labs({ get, post }: ReturnType<typeof router>) {
  get("/api/v1/lessons/{id}/labs", (call) => {
    const user = signedIn(call);
    const lesson = lessons.find((item) => item.id === call.params.id);
    if (!lesson) throw notFound();
    if (lesson.id !== LAB_LESSON) return [];
    return [card(user, templates[0]!)];
  });
  get("/api/v1/labs/playgrounds", (call) => {
    signedIn(call);
    return templates
      .filter((template) => template.playground)
      .map(({ id: templateId, title, description, kind, plan, ttlMinutes, category }) => ({
        templateId,
        title,
        description,
        kind,
        plan,
        ttlMinutes,
        category,
      }));
  });
  post("/api/v1/labs/sessions", (call) => {
    const user = signedIn(call);
    const body = call.body as Schemas["StartSession"];
    const template = templates.find((item) => item.id === body.templateId);
    if (!template) throw notFound();
    if (!template.playground && !body.lessonId) throw refuse(422, "lab-lesson-required");
    if (!template.playground && body.lessonId !== LAB_LESSON)
      throw refuse(422, "lab-lesson-mismatch");
    return start(user, template, template.playground ? "playground" : "lesson");
  });
  get("/api/v1/me/labs/sessions", (call) => {
    const user = signedIn(call);
    const live = call.query.get("live") === "true";
    return [...entries.values()]
      .filter((entry) => entry.user === user && (!live || isLive(entry.session)))
      .map((entry) => structuredClone(entry.session))
      .reverse();
  });
  get("/api/v1/labs/sessions/{id}", (call) => structuredClone(mine(call).session));
  get("/api/v1/labs/sessions/{id}/checks", (call) => structuredClone(mine(call).runs));
  post("/api/v1/labs/sessions/{id}/checks", (call) => {
    const entry = mine(call);
    const { state } = entry.session;
    if (entry.session.purpose === "playground") throw refuse(409, "lab-no-checks");
    if (state === "passed") throw refuse(409, "lab-passed");
    if (state === "checking") throw refuse(409, "lab-check-running");
    if (state !== "ready" && state !== "failed") throw refuse(409, "lab-not-usable");
    const answers = (call.body as Schemas["CheckRequest"] | undefined)?.answers ?? {};
    if (Object.values(answers).some((value) => value.length > 500))
      throw new Fail(422, "unprocessable");
    return structuredClone(runChecks(entry, answers));
  });
  post("/api/v1/labs/sessions/{id}/extend", (call) => {
    const entry = mine(call);
    const { session } = entry;
    if (session.state === "passed") throw refuse(409, "lab-passed");
    if (!USABLE.includes(session.state) || !session.expiresAt) throw refuse(409, "lab-not-usable");
    if (session.extendsLeft === 0) throw refuse(409, "lab-no-extensions");
    session.extendsLeft -= 1;
    session.expiresAt = new Date(
      Date.parse(session.expiresAt) + session.extendMinutes * MINUTE,
    ).toISOString();
    publish(entry, "extended");
    return structuredClone(session);
  });
  post("/api/v1/labs/sessions/{id}/stop", (call) => {
    const entry = mine(call);
    if (isLive(entry.session)) endSession(entry, "stopped");
    return structuredClone(entry.session);
  });
  post("/api/v1/labs/sessions/{id}/terminal", (call) => {
    const entry = mine(call);
    if (!USABLE.includes(entry.session.state)) throw refuse(409, "lab-not-usable");
    return {
      url: `ws://127.0.0.1:4010/terminal/v1/sessions/${entry.session.id}?ticket=t${++tickets}`,
      expiresAt: new Date(Date.now() + MINUTE).toISOString(),
    };
  });
}

/** `GET /api/v1/labs/sessions/{id}/events`: the event stream (text/event-stream). */
export const EVENTS: keyof Paths = "/api/v1/labs/sessions/{id}/events";
const EVENTS_PATH = /^\/api\/v1\/labs\/sessions\/([^/]+)\/events$/;

/** Serves the stream when the request is for it; `false` otherwise. */
export function labEvents(
  request: IncomingMessage,
  response: ServerResponse,
  pathname: string,
  user: string | null,
): boolean {
  const match = EVENTS_PATH.exec(pathname);
  if (!match) return false;
  const entry = entries.get(match[1] ?? "");
  if (!user || !entry || entry.user !== user) {
    response.writeHead(user ? 404 : 401, { "content-type": "application/problem+json" });
    response.end(
      JSON.stringify(new Fail(user ? 404 : 401, user ? "not-found" : "unauthorized").problem),
    );
    return true;
  }
  response.writeHead(200, {
    "content-type": "text/event-stream",
    "cache-control": "no-cache",
    connection: "keep-alive",
  });
  let seq = 0;
  const write = (event: Schemas["LabEvent"]) => {
    response.write(`id: ${++seq}\nevent: ${event.kind}\ndata: ${JSON.stringify(event)}\n\n`);
    if (!isLive(event.session)) finish();
  };
  const keepAlive = setInterval(() => response.write(": keep-alive\n\n"), 15_000);
  const finish = () => {
    clearInterval(keepAlive);
    events.off(entry.session.id, write);
    response.end();
  };
  events.on(entry.session.id, write);
  request.on("close", finish);
  write({
    kind: "snapshot",
    session: structuredClone(entry.session),
    checkRun: entry.runs[0] ? structuredClone(entry.runs[0]) : null,
    minutesLeft: null,
  });
  return true;
}

type Control = {
  set?: "queued" | "provisioning" | "error" | "expired";
  position?: number;
  hold?: boolean;
  solved?: boolean;
  simulated?: boolean;
  /** Seconds until the session expires; sends `expiring` with the minutes left. */
  expiresIn?: number;
  /** With `set: "error"`: the session's `errorCode` (default `LAB-RUNTIME`; any text works). */
  errorCode?: string;
};

/** `POST /e2e/labs?user=…`: moves the user's live session, as the lab services would. */
export function control(user: string, body: Control): Session | null {
  const entry = liveOf(user);
  if (!entry) return null;
  const { session } = entry;
  if (body.solved !== undefined) entry.solved = body.solved;
  if (body.simulated !== undefined) {
    session.simulated = body.simulated;
    publish(entry, "state");
  }
  if (body.expiresIn !== undefined) {
    session.expiresAt = new Date(Date.now() + body.expiresIn * 1000).toISOString();
    publish(entry, "expiring", { minutesLeft: Math.ceil(body.expiresIn / 60) });
  }
  if (body.set === "queued") {
    stopTimer(entry);
    session.state = "queued";
    session.queuePosition = body.position ?? 1;
    session.queueEtaMinutes = (body.position ?? 1) * 3;
    publish(entry, "queue");
  }
  if (body.set === "provisioning") provision(entry, body.hold);
  if (body.set === "error") {
    stopTimer(entry);
    session.state = "error";
    session.errorCode = body.errorCode ?? "LAB-RUNTIME";
    session.endReason = "error";
    session.endedAt = new Date().toISOString();
    session.provisioning = STEPS.map((key, i) => ({
      key,
      state: i === 0 ? "done" : i === 1 ? "failed" : "pending",
    }));
    publish(entry, "ended");
  }
  if (body.set === "expired") endSession(entry, "expired");
  return structuredClone(session);
}

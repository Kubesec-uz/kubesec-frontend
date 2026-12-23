import { createHash, randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Schemas } from "@kubesec/api-client";
import { isLocale, type Locale } from "@kubesec/i18n";
import { Binary, Fail, id, notFound, perUser, signedIn, type Call, type router } from "./http.ts";
import { LAB_TEMPLATE, allSessions, isLive, start, templates } from "./labs.ts";

/**
 * CTF (step 20 contract, section 3): challenges, events, the learners' routes with the event's
 * stream, and the administrators' routes. Every signed-in person has their own copy of
 * everything, so tests that run together do not see each other, and what an administrator makes
 * in the admin app is what the same person then meets in the web app. The seed has an event in
 * every state a learner can meet. Sample texts are placeholders (`[MATN]`): nothing here is
 * content.
 *
 * As core-api, no answer carries a flag. The fixture keeps the flags in plain, because it has to
 * check them; the tests know the seeded ones (`FLAGS`) and ask `/e2e/ctf` for a dynamic one.
 */

type RichNode = Schemas["RichNode"];
type Status = Schemas["ChallengeStatus"];

type Hint = Schemas["AdminHint"] & { eventId?: string; addedAt?: number };
type Challenge = {
  id: string;
  slug: string;
  kind: Schemas["ChallengeKind"];
  category: Schemas["Category"];
  difficulty: Schemas["ChallengeDifficulty"];
  status: Status;
  author: string;
  tags: string[];
  title: string;
  description: RichNode[];
  translations: Schemas["TranslationView"][];
  scoring: Schemas["Scoring"];
  points: number;
  minPoints: number;
  decay: number;
  flagKind: Schemas["FlagKind"];
  /** The plain flag or pattern: only ever compared, never answered. */
  flag: string | null;
  flagCaseSensitive: boolean;
  flagTrim: boolean;
  templateId: string | null;
  hints: Hint[];
  attachments: (Schemas["AdminAttachment"] & { bytes: Buffer })[];
  createdAt: string;
  updatedAt: string;
};

type Solve = { challengeId: string; scorer: string; at: number; first: boolean };
type Scorer = {
  id: string;
  kind: Schemas["ScorerKind"];
  name: string | null;
  me: boolean;
  disqualified: string | null;
};
type Team = { id: string; name: string; joinCode: string; members: Schemas["TeamMember"][] };
type Event = {
  id: string;
  slug: string;
  title: string;
  titleRu: string | null;
  titleEn: string | null;
  description: RichNode[] | null;
  startsAt: number;
  endsAt: number;
  freezeAt: number | null;
  access: Schemas["EventAccess"];
  classId: string | null;
  inviteCode: string | null;
  mode: Schemas["EventMode"];
  maxTeamSize: number | null;
  published: boolean;
  writeupsOpen: boolean;
  scoreboardRevealed: boolean;
  challenges: { id: string; hidden: boolean }[];
  extraHints: Hint[];
  joined: boolean;
  team: Team | null;
  /** The other scorers on the board, and the caller once joined (`me`). */
  scorers: Scorer[];
  solves: Solve[];
  unlocks: { hintId: string; cost: number }[];
  submissions: Schemas["SubmissionView"][];
  incidents: Schemas["IncidentView"][];
  instances: number;
  /** When the caller sent flags, for the rate limit: per challenge. */
  tries: Map<string, number[]>;
  createdAt: string;
  updatedAt: string;
};
type State = { challenges: Challenge[]; events: Event[] };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ME = id(0xc7f0);
const iso = (at: number) => new Date(at).toISOString();
const sha256 = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
const p = (text: string): RichNode => ({ kind: "p", content: [text] });

/** The seeded challenges. */
export const CHALLENGE = {
  web: id(0xc701),
  crypto: id(0xc702),
  instance: id(0xc703),
  draft: id(0xc704),
} as const;
/** The seeded events, by slug. */
export const EVENT = {
  running: "running-ctf",
  frozen: "frozen-ctf",
  teams: "teams-ctf",
  invite: "invite-ctf",
  finished: "finished-ctf",
} as const;
/** What the seeded static challenges take, and the seeded invite and team codes. */
export const FLAGS = { web: "KUBESEC{web-one}", crypto: "KUBESEC{crypto-two}" } as const;
export const INVITE_CODE = "INVITE-2026";
export const TEAM_CODE = "TEAM-CODE-1";
/** A file of the seeded crypto challenge. */
export const ATTACHMENT = { id: id(0xc7a1), name: "cipher.txt", text: "[MATN] cipher\n" } as const;

/** The flag of a learner's own for an instance challenge (as core-api: one per user). */
const dynamicFlag = (user: string, challengeId: string) =>
  `KUBESEC{${sha256(`${user}:${challengeId}`).slice(0, 32)}}`;

const AT = "2026-12-01T09:00:00Z";

function seedChallenges(): Challenge[] {
  const base = {
    author: "[ISM]",
    tags: [] as string[],
    translations: [] as Schemas["TranslationView"][],
    scoring: "static" as const,
    minPoints: 100,
    decay: 10,
    flagKind: "static" as const,
    flagCaseSensitive: true,
    flagTrim: true,
    templateId: null,
    hints: [] as Hint[],
    attachments: [] as Challenge["attachments"],
    createdAt: AT,
    updatedAt: AT,
  };
  const file = Buffer.from(ATTACHMENT.text);
  return [
    {
      ...base,
      id: CHALLENGE.web,
      slug: "web-one",
      kind: "static",
      category: "web",
      difficulty: "easy",
      status: "published",
      title: "Web-1 [MATN]",
      description: [
        p("[MATN] uz"),
        { kind: "ul", items: [["[MATN] 1"], [{ text: "kubectl get pods", code: true }]] },
      ],
      translations: [
        { locale: "ru", title: "Web-1 [MATN] ru", description: [p("[MATN] ru")], updatedAt: AT },
        { locale: "en", title: "Web-1 [MATN] en", description: [p("[MATN] en")], updatedAt: AT },
      ],
      tags: ["http"],
      points: 100,
      flag: FLAGS.web,
    },
    {
      ...base,
      id: CHALLENGE.crypto,
      slug: "crypto-two",
      kind: "static",
      category: "crypto",
      difficulty: "medium",
      status: "published",
      title: "Crypto-2 [MATN]",
      description: [p("[MATN]")],
      scoring: "dynamic",
      points: 300,
      minPoints: 100,
      decay: 5,
      flag: FLAGS.crypto,
      hints: [
        { id: id(0xc7b1), body: "[MATN] 1", bodyRu: null, bodyEn: null, cost: 0 },
        { id: id(0xc7b2), body: "[MATN] 2", bodyRu: null, bodyEn: null, cost: 50 },
        {
          id: id(0xc7b3),
          body: "[MATN] 3",
          bodyRu: null,
          bodyEn: null,
          cost: 0,
          unlockAfterMinutes: 100_000,
        },
      ],
      attachments: [
        {
          id: ATTACHMENT.id,
          name: ATTACHMENT.name,
          contentType: "text/plain",
          sizeBytes: file.length,
          sha256: sha256(file),
          bytes: file,
        },
      ],
    },
    {
      ...base,
      id: CHALLENGE.instance,
      slug: "cluster-three",
      kind: "instance",
      category: "k8s",
      difficulty: "hard",
      status: "published",
      title: "K8s-3 [MATN]",
      description: [p("[MATN]")],
      points: 500,
      flagKind: "dynamic",
      flag: null,
      templateId: LAB_TEMPLATE,
    },
    {
      ...base,
      id: CHALLENGE.draft,
      slug: "draft-four",
      kind: "static",
      category: "misc",
      difficulty: "insane",
      status: "draft",
      title: "Misc-4 [MATN]",
      description: [],
      points: 50,
      flag: null,
    },
  ];
}

const rival = (n: number, name: string | null): Scorer => ({
  id: id(0xc7d0 + n),
  kind: "user",
  name,
  me: false,
  disqualified: null,
});

function seedEvents(): Event[] {
  const now = Date.now();
  const three = [CHALLENGE.web, CHALLENGE.crypto, CHALLENGE.instance].map((challengeId) => ({
    id: challengeId,
    hidden: false,
  }));
  const base = (n: number, slug: string, title: string): Event => ({
    id: id(0xc7e0 + n),
    slug,
    title: `${title} [MATN]`,
    titleRu: `${title} [MATN] ru`,
    titleEn: `${title} [MATN] en`,
    description: [p("[MATN]")],
    startsAt: now - HOUR,
    endsAt: now + 2 * DAY,
    freezeAt: null,
    access: "everyone",
    classId: null,
    inviteCode: null,
    mode: "solo",
    maxTeamSize: null,
    published: true,
    writeupsOpen: false,
    scoreboardRevealed: false,
    challenges: structuredClone(three),
    extraHints: [],
    joined: false,
    team: null,
    scorers: [rival(1, "[ISM] 1"), rival(2, null)],
    solves: [
      { challengeId: CHALLENGE.web, scorer: id(0xc7d1), at: now - 40 * MINUTE, first: true },
      { challengeId: CHALLENGE.web, scorer: id(0xc7d2), at: now - 30 * MINUTE, first: false },
    ],
    unlocks: [],
    submissions: [],
    incidents: [],
    instances: 0,
    tries: new Map(),
    createdAt: AT,
    updatedAt: AT,
  });
  const frozen = base(2, EVENT.frozen, "Frozen CTF");
  frozen.freezeAt = now - 10 * MINUTE;
  frozen.joined = true;
  frozen.scorers.push(me("aziza"));
  frozen.incidents.push({
    id: id(0xc7f1),
    kind: "shared_flag",
    at: iso(now - 20 * MINUTE),
    user: "[ISM] 1",
    userId: id(0xc7d1),
    otherUser: "[ISM] 2",
    otherUserId: id(0xc7d2),
    challenge: "K8s-3 [MATN]",
    challengeId: CHALLENGE.instance,
  });
  const teams = base(3, EVENT.teams, "Teams CTF");
  teams.mode = "teams";
  teams.maxTeamSize = 3;
  teams.scorers = [];
  teams.solves = [];
  const invite = base(4, EVENT.invite, "Invite CTF");
  invite.access = "invite";
  invite.inviteCode = INVITE_CODE;
  invite.startsAt = now + 3 * DAY;
  invite.endsAt = now + 5 * DAY;
  invite.scorers = [];
  invite.solves = [];
  const finished = base(5, EVENT.finished, "Finished CTF");
  finished.startsAt = now - 6 * DAY;
  finished.endsAt = now - 5 * DAY;
  finished.joined = true;
  finished.scorers.push(me("aziza"));
  finished.solves = finished.solves.map((solve) => ({ ...solve, at: now - 5.5 * DAY }));
  return [base(1, EVENT.running, "Running CTF"), frozen, teams, invite, finished];
}

function me(user: string): Scorer {
  return { id: ME, kind: "user", name: user.split(".")[0] ?? user, me: true, disqualified: null };
}

const stateOf = perUser((): State => ({ challenges: seedChallenges(), events: seedEvents() }));

// ---- Derived values ---------------------------------------------------------------------------

function stateAt(event: Event, now = Date.now()): Schemas["EventState"] {
  if (!event.published) return "draft";
  if (now < event.startsAt) return "scheduled";
  if (now >= event.endsAt) return "finished";
  return event.freezeAt !== null && now >= event.freezeAt ? "frozen" : "running";
}
const started = (event: Event) => ["running", "frozen", "finished"].includes(stateAt(event));
const takesFlags = (event: Event) => ["running", "frozen"].includes(stateAt(event));

/** Solves that count: of scorers who are not disqualified, up to `until`. */
const counted = (event: Event, until = Infinity) =>
  event.solves.filter(
    (solve) =>
      solve.at <= until &&
      !event.scorers.find((scorer) => scorer.id === solve.scorer)?.disqualified,
  );

/** What a challenge is worth after `n` solves (backend D-234). */
function worth(challenge: Challenge, n: number): number {
  if (challenge.scoring === "static") return challenge.points;
  const { points, minPoints, decay } = challenge;
  return Math.max(minPoints, Math.ceil(points - ((points - minPoints) * n * n) / (decay * decay)));
}

function valueOf(state: State, event: Event, challengeId: string, until = Infinity): number {
  const challenge = state.challenges.find((item) => item.id === challengeId);
  if (!challenge) return 0;
  const solves = counted(event, until).filter((solve) => solve.challengeId === challengeId).length;
  return worth(challenge, Math.max(0, solves - 1));
}

/** The scorer the caller's flags count for: their team in a team event. */
const myScorer = (event: Event) => (event.mode === "teams" ? event.team?.id : ME) ?? null;

type Row = Schemas["AdminScoreRow"] & { isMe: boolean; shown: string | null };

function rows(state: State, event: Event, until = Infinity): Row[] {
  const visible = new Set(event.challenges.filter((item) => !item.hidden).map((item) => item.id));
  const scored = event.scorers.map((scorer) => {
    const solves = counted(event, until).filter(
      (solve) => solve.scorer === scorer.id && visible.has(solve.challengeId),
    );
    const hintCost = scorer.me ? event.unlocks.reduce((sum, unlock) => sum + unlock.cost, 0) : 0;
    const last = Math.max(0, ...solves.map((solve) => solve.at));
    return {
      id: scorer.id,
      kind: scorer.kind,
      name: scorer.name ?? "[ISM]",
      shown: scorer.name,
      isMe: scorer.me,
      disqualified: scorer.disqualified !== null,
      disqualifiedReason: scorer.disqualified,
      solves: solves.length,
      firstBloods: solves.filter((solve) => solve.first).length,
      hintCost,
      points:
        solves.reduce((sum, solve) => sum + valueOf(state, event, solve.challengeId, until), 0) -
        hintCost,
      lastSolveAt: last ? iso(last) : null,
      last,
      rank: null as number | null,
    };
  });
  scored.sort((a, b) => b.points - a.points || a.last - b.last);
  let rank = 0;
  for (const row of scored) row.rank = row.disqualified ? null : ++rank;
  return scored;
}

// ---- The stream -------------------------------------------------------------------------------

const nudges = new EventEmitter();
nudges.setMaxListeners(0);
const channel = (user: string, slug: string) => `${user} ${slug}`;
const nudge = (user: string, event: Event, kind: Schemas["StreamEventKind"]) =>
  nudges.emit(channel(user, event.slug), kind);

const STREAM = /^\/api\/v1\/ctf\/events\/([^/]+)\/stream$/;

/** `GET /api/v1/ctf/events/{slug}/stream` (text/event-stream); `false` for any other path. */
export function ctfStream(
  request: IncomingMessage,
  response: ServerResponse,
  pathname: string,
  user: string | null,
): boolean {
  const match = STREAM.exec(pathname);
  if (!match) return false;
  const event = user
    ? stateOf(user).events.find((item) => item.slug === match[1] && item.published)
    : null;
  const allowed = event && (event.access === "everyone" || event.joined);
  if (!user || !event || !allowed) {
    const status = !user ? 401 : event ? 403 : 404;
    const code = !user ? "unauthorized" : event ? "ctf-not-joined" : "not-found";
    response.writeHead(status, { "content-type": "application/problem+json" });
    response.end(JSON.stringify(new Fail(status, code).problem));
    return true;
  }
  response.writeHead(200, {
    "content-type": "text/event-stream",
    "cache-control": "no-cache",
    connection: "keep-alive",
  });
  const write = (kind: Schemas["StreamEventKind"]) =>
    response.write(`event: ${kind}\ndata: ${JSON.stringify({ kind })}\n\n`);
  const keepAlive = setInterval(() => response.write(": keep-alive\n\n"), 15_000);
  const name = channel(user, event.slug);
  nudges.on(name, write);
  request.on("close", () => {
    clearInterval(keepAlive);
    nudges.off(name, write);
  });
  // As core-api: the first message says "read everything".
  write("event");
  return true;
}

// ---- For the tests ----------------------------------------------------------------------------

type Control = {
  event: string;
  /** Another scorer solves this challenge now, as a learner elsewhere would. */
  rivalSolves?: string;
  /** The board freezes now. */
  freeze?: boolean;
  /** The caller's dynamic flag of this challenge. */
  flagOf?: string;
  /** Another participant's dynamic flag of this challenge. */
  otherFlagOf?: string;
};

/** `POST /e2e/ctf?user=…`: moves an event of the user as other people and time would. */
export function ctfControl(user: string, body: Control) {
  const state = stateOf(user);
  const event = state.events.find((item) => item.slug === body.event);
  if (!event) throw notFound();
  if (body.rivalSolves) {
    const scorer = event.scorers.find((item) => !item.me);
    if (!scorer) throw new Fail(400, "bad-request");
    const first = !event.solves.some((solve) => solve.challengeId === body.rivalSolves);
    event.solves.push({ challengeId: body.rivalSolves, scorer: scorer.id, at: Date.now(), first });
    nudge(user, event, "scoreboard");
  }
  if (body.freeze) {
    event.freezeAt = Date.now() - 1;
    nudge(user, event, "event");
  }
  return {
    state: stateAt(event),
    flag: body.flagOf ? dynamicFlag(user, body.flagOf) : null,
    otherFlag: body.otherFlagOf ? dynamicFlag("someone-else", body.otherFlagOf) : null,
  };
}

// ---- Views ------------------------------------------------------------------------------------

const titleOf = (event: Event, locale: Locale) =>
  (locale === "ru" ? event.titleRu : locale === "en" ? event.titleEn : null) ?? event.title;

const cardOf = (event: Event, locale: Locale): Schemas["EventCard"] => ({
  slug: event.slug,
  title: titleOf(event, locale),
  state: stateAt(event),
  startsAt: iso(event.startsAt),
  endsAt: iso(event.endsAt),
  freezeAt: event.freezeAt === null ? null : iso(event.freezeAt),
  mode: event.mode,
  access: event.access,
  joined: event.joined,
  participants: event.scorers.length,
});

const solvedByMe = (event: Event, challengeId: string) =>
  event.solves.some(
    (solve) => solve.challengeId === challengeId && solve.scorer === myScorer(event),
  );

function detailOf(state: State, event: Event, locale: Locale): Schemas["EventDetail"] {
  const board = event.joined && started(event);
  return {
    ...cardOf(event, locale),
    description: event.description,
    maxTeamSize: event.maxTeamSize,
    writeupsOpen: event.writeupsOpen,
    me: {
      joined: event.joined,
      disqualified: Boolean(event.scorers.find((scorer) => scorer.me)?.disqualified),
      team: event.team
        ? {
            ...event.team,
            locked: event.solves.some((solve) => solve.scorer === event.team?.id),
          }
        : null,
    },
    challenges: board
      ? event.challenges
          .filter((item) => !item.hidden)
          .flatMap((item) => {
            const challenge = state.challenges.find((found) => found.id === item.id);
            if (!challenge) return [];
            const text = textOf(challenge, locale);
            return [
              {
                id: challenge.id,
                title: text.title,
                category: challenge.category,
                difficulty: challenge.difficulty,
                kind: challenge.kind,
                value: valueOf(state, event, challenge.id),
                solves: counted(event).filter((solve) => solve.challengeId === challenge.id).length,
                solvedByMe: solvedByMe(event, challenge.id),
                tags: challenge.tags,
              },
            ];
          })
      : null,
  };
}

/** The challenge's text in `locale` when it has one, else Uzbek (whole-entity fallback). */
function textOf(challenge: Challenge, locale: Locale) {
  const found = challenge.translations.find((item) => item.locale === locale);
  return found
    ? { locale, title: found.title, description: found.description }
    : { locale: "uz" as const, title: challenge.title, description: challenge.description };
}

const hintText = (hint: Hint, locale: Locale) =>
  (locale === "ru" ? hint.bodyRu : locale === "en" ? hint.bodyEn : null) ?? hint.body;

function challengeDetail(
  user: string,
  state: State,
  challenge: Challenge,
  locale: Locale,
  event: Event | null,
): Schemas["ChallengeDetail"] {
  const text = textOf(challenge, locale);
  const hints = [...challenge.hints, ...(event?.extraHints ?? [])].filter(
    (hint) => !hint.eventId || hint.eventId === event?.id,
  );
  const session = event
    ? allSessions().find(
        (entry) => entry.user === user && entry.session.purpose === "ctf" && isLive(entry.session),
      )?.session
    : undefined;
  return {
    id: challenge.id,
    title: text.title,
    description: text.description,
    locale: text.locale,
    // The server fills this in from the request's language.
    localeFallback: false,
    author: challenge.author,
    category: challenge.category,
    difficulty: challenge.difficulty,
    kind: challenge.kind,
    tags: challenge.tags,
    value: event ? valueOf(state, event, challenge.id) : challenge.points,
    solves: event ? counted(event).filter((solve) => solve.challengeId === challenge.id).length : 0,
    solvedByMe: event ? solvedByMe(event, challenge.id) : false,
    attachments: challenge.attachments.map(({ id: fileId, name, sizeBytes }) => ({
      id: fileId,
      name,
      sizeBytes,
    })),
    hints: hints.map((hint) => {
      const unlocked = event?.unlocks.some((unlock) => unlock.hintId === hint.id) ?? false;
      const from = hint.addedAt ?? event?.startsAt ?? Date.now();
      return {
        id: hint.id,
        cost: hint.cost,
        locked: !unlocked,
        availableAt: hint.unlockAfterMinutes ? iso(from + hint.unlockAfterMinutes * MINUTE) : null,
        body: unlocked ? hintText(hint, locale) : null,
      };
    }),
    instance:
      challenge.kind === "instance"
        ? { sessionId: session?.id ?? null, state: session?.state ?? null }
        : null,
  };
}

const adminChallenge = (challenge: Challenge): Schemas["AdminChallenge"] => ({
  id: challenge.id,
  slug: challenge.slug,
  kind: challenge.kind,
  category: challenge.category,
  difficulty: challenge.difficulty,
  status: challenge.status,
  author: challenge.author,
  tags: challenge.tags,
  title: challenge.title,
  description: challenge.description,
  translations: challenge.translations,
  scoring: challenge.scoring,
  points: challenge.points,
  minPoints: challenge.minPoints,
  decay: challenge.decay,
  flagKind: challenge.flagKind,
  flagSet: challenge.flagKind === "dynamic" || challenge.flag !== null,
  flagCaseSensitive: challenge.flagCaseSensitive,
  flagTrim: challenge.flagTrim,
  templateId: challenge.templateId,
  hints: challenge.hints.map(({ eventId: _e, addedAt: _a, ...hint }) => hint),
  attachments: challenge.attachments.map(({ bytes: _bytes, ...file }) => file),
  createdAt: challenge.createdAt,
  updatedAt: challenge.updatedAt,
});

function adminEvent(state: State, event: Event): Schemas["AdminEvent"] {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    titleRu: event.titleRu,
    titleEn: event.titleEn,
    description: event.description,
    startsAt: iso(event.startsAt),
    endsAt: iso(event.endsAt),
    freezeAt: event.freezeAt === null ? null : iso(event.freezeAt),
    access: event.access,
    classId: event.classId,
    inviteCodeSet: event.inviteCode !== null,
    mode: event.mode,
    maxTeamSize: event.maxTeamSize,
    participants: event.scorers.length,
    publishedAt: event.published ? event.updatedAt : null,
    scoreboardRevealed: event.scoreboardRevealed,
    state: stateAt(event),
    writeupsOpen: event.writeupsOpen,
    challenges: event.challenges.flatMap((item) => {
      const challenge = state.challenges.find((found) => found.id === item.id);
      return challenge
        ? [
            {
              id: challenge.id,
              slug: challenge.slug,
              title: challenge.title,
              category: challenge.category,
              difficulty: challenge.difficulty,
              status: challenge.status,
              hidden: item.hidden,
            },
          ]
        : [];
    }),
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

// ---- Checks -----------------------------------------------------------------------------------

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function invalid(field: string, message = `${field} is not valid`): Fail {
  const fail = new Fail(422, "validation", message);
  fail.problem.errors = [{ field, code: "invalid", message }];
  return fail;
}

/** A refusal with a code of its own and a text for people, as core-api writes one. */
const refuse = (status: number, code: string, detail: string) => new Fail(status, code, detail);

function setFlag(challenge: Challenge, flag: Schemas["FlagInput"]) {
  if (flag.kind === "dynamic" && challenge.kind !== "instance") {
    throw invalid("flag.kind", "A dynamic flag needs an instance challenge");
  }
  if (flag.kind !== "dynamic" && !flag.value?.trim()) throw invalid("flag.value");
  challenge.flagKind = flag.kind;
  challenge.flag = flag.kind === "dynamic" ? null : (flag.value ?? null);
  challenge.flagCaseSensitive = flag.caseSensitive ?? true;
  challenge.flagTrim = flag.trim ?? true;
}

/** Whether what was typed is the challenge's flag for this user. */
function matches(user: string, challenge: Challenge, typed: string): boolean {
  const norm = (text: string) => {
    const trimmed = challenge.flagTrim ? text.trim() : text;
    return challenge.flagCaseSensitive ? trimmed : trimmed.toLowerCase();
  };
  if (challenge.flagKind === "dynamic") {
    return norm(typed) === norm(dynamicFlag(user, challenge.id));
  }
  if (challenge.flag === null) return false;
  if (challenge.flagKind === "regex")
    return new RegExp(`^(?:${challenge.flag})$`).test(norm(typed));
  return norm(typed) === norm(challenge.flag);
}

/**
 * A challenge's YAML, as far as the tests need it: top-level `key: value` lines and a `flag:`
 * block. Every error has its line, like core-api's validator.
 */
function parseYaml(source: string) {
  const errors: Schemas["TemplateError"][] = [];
  const values = new Map<string, string>();
  const flag = new Map<string, string>();
  let block: string | null = null;
  source.split("\n").forEach((raw, i) => {
    const line = raw.replace(/\s+$/, "");
    if (line.trim() === "" || line.trim().startsWith("#")) return;
    if (line.includes("\t")) {
      errors.push({ line: i + 1, column: 1, path: null, message: "tabs are not allowed in YAML" });
      return;
    }
    const match = /^(\s*)([a-z_]+):\s*(.*)$/.exec(line);
    if (!match) {
      errors.push({ line: i + 1, column: 1, path: null, message: "expected `key: value`" });
      return;
    }
    const [, indent = "", key = "", rest = ""] = match;
    const value = rest.replace(/^["']|["']$/g, "");
    if (indent === "") {
      block = value === "" ? key : null;
      if (value !== "") values.set(key, value);
    } else if (block === "flag") {
      flag.set(key, value);
    }
  });
  for (const key of ["slug", "kind", "category", "difficulty", "title", "scoring", "points"]) {
    if (!values.has(key) && errors.length === 0) {
      errors.push({ line: 1, column: 1, path: `/${key}`, message: `"${key}" is required` });
    }
  }
  const slug = values.get("slug");
  if (slug !== undefined && !SLUG.test(slug)) {
    const line = source.split("\n").findIndex((text) => text.startsWith("slug:")) + 1;
    errors.push({ line, column: 7, path: "/slug", message: "does not match the slug pattern" });
  }
  return { errors, values, flag };
}

const yamlOf = (challenge: Challenge) =>
  [
    `id: ${challenge.id}`,
    `slug: ${challenge.slug}`,
    `kind: ${challenge.kind}`,
    `category: ${challenge.category}`,
    `difficulty: ${challenge.difficulty}`,
    `title: "${challenge.title}"`,
    `scoring: ${challenge.scoring}`,
    `points: ${challenge.points}`,
    ...(challenge.flagKind === "dynamic"
      ? ["flag:", "  kind: dynamic"]
      : challenge.flag === null
        ? []
        : // As core-api: a keyed hash, never the flag.
          ["flag:", `  kind: ${challenge.flagKind}`, `  hash: ${sha256(`key:${challenge.flag}`)}`]),
    "",
  ].join("\n");

// ---- Routes -----------------------------------------------------------------------------------

/** Tries a user may make at one challenge in a minute (backend D-236). */
const TRIES_A_MINUTE = 5;

export function ctf(routes: ReturnType<typeof router>) {
  const mine = (call: Call) => stateOf(signedIn(call));
  const eventOf = (call: Call) => {
    const event = mine(call).events.find(
      (item) => item.slug === call.params.slug && item.published,
    );
    if (!event) throw notFound();
    return event;
  };
  /** A challenge of the event, for a participant of a started event. */
  const boardChallenge = (call: Call) => {
    const event = eventOf(call);
    if (!event.joined) throw refuse(403, "ctf-not-joined", "[MATN] ctf-not-joined");
    const entry = event.challenges.find((item) => item.id === call.params.id && !item.hidden);
    const challenge = mine(call).challenges.find((item) => item.id === entry?.id);
    if (!started(event) || !challenge) throw notFound();
    return { event, challenge };
  };
  const join = (call: Call, event: Event) => {
    const user = signedIn(call);
    event.joined = true;
    if (event.mode === "solo" && !event.scorers.some((scorer) => scorer.me)) {
      event.scorers.push(me(user));
    }
    nudge(user, event, "event");
  };

  // ---- Learners
  routes.get("/api/v1/ctf/events", (call) =>
    mine(call)
      .events.filter((event) => event.published)
      .map((event) => cardOf(event, call.locale)),
  );

  routes.get("/api/v1/ctf/events/{slug}", (call) =>
    detailOf(mine(call), eventOf(call), call.locale),
  );

  routes.post("/api/v1/ctf/events/{slug}/join", (call) => {
    const user = signedIn(call);
    const event = eventOf(call);
    if (user.startsWith("yangi")) throw new Fail(403, "email-unverified");
    if (stateAt(event) === "finished") throw refuse(409, "ctf-finished", "[MATN] ctf-finished");
    const { inviteCode } = (call.body ?? {}) as Schemas["JoinEvent"];
    if (event.access === "invite" && inviteCode !== event.inviteCode) {
      throw refuse(403, "ctf-invite-wrong", "[MATN] ctf-invite-wrong");
    }
    if (event.access === "class") throw refuse(403, "ctf-not-in-class", "[MATN] ctf-not-in-class");
    join(call, event);
    return detailOf(mine(call), event, call.locale);
  });

  routes.post("/api/v1/ctf/events/{slug}/teams", (call) => {
    const user = signedIn(call);
    const event = eventOf(call);
    const name = ((call.body ?? {}) as Schemas["CreateTeam"]).name?.trim();
    if (event.mode !== "teams") throw refuse(409, "ctf-solo-event", "[MATN] ctf-solo-event");
    if (event.team) throw refuse(409, "ctf-in-team", "[MATN] ctf-in-team");
    if (!name) throw invalid("name");
    if (name === "taken") {
      throw refuse(409, "ctf-team-name-taken", "[MATN] ctf-team-name-taken");
    }
    event.team = {
      id: randomUUID(),
      name,
      joinCode: `T-${randomUUID().slice(0, 8)}`,
      members: [{ userId: ME, name: me(user).name ?? "", captain: true }],
    };
    event.scorers.push({ id: event.team.id, kind: "team", name, me: true, disqualified: null });
    nudge(user, event, "event");
    return detailOf(mine(call), event, call.locale);
  });

  routes.post("/api/v1/ctf/events/{slug}/teams/join", (call) => {
    const user = signedIn(call);
    const event = eventOf(call);
    if (event.mode !== "teams") throw refuse(409, "ctf-solo-event", "[MATN] ctf-solo-event");
    if (event.team) throw refuse(409, "ctf-in-team", "[MATN] ctf-in-team");
    if (((call.body ?? {}) as Schemas["JoinTeam"]).code !== TEAM_CODE) throw notFound();
    event.team = {
      id: randomUUID(),
      name: "[ISM] team",
      joinCode: TEAM_CODE,
      members: [
        { userId: id(0xc7d1), name: "[ISM] 1", captain: true },
        { userId: ME, name: me(user).name ?? "", captain: false },
      ],
    };
    event.scorers.push({
      id: event.team.id,
      kind: "team",
      name: event.team.name,
      me: true,
      disqualified: null,
    });
    nudge(user, event, "event");
    return detailOf(mine(call), event, call.locale);
  });

  routes.get("/api/v1/ctf/events/{slug}/challenges/{id}", (call) => {
    const { event, challenge } = boardChallenge(call);
    return challengeDetail(signedIn(call), mine(call), challenge, call.locale, event);
  });

  routes.post("/api/v1/ctf/events/{slug}/challenges/{id}/hints/{hintId}/unlock", (call) => {
    const { event, challenge } = boardChallenge(call);
    if (!takesFlags(event)) throw refuse(409, "ctf-not-running", "[MATN] ctf-not-running");
    const hint = [...challenge.hints, ...event.extraHints].find(
      (item) => item.id === call.params.hintId,
    );
    if (!hint) throw notFound();
    const from = hint.addedAt ?? event.startsAt;
    if (hint.unlockAfterMinutes && Date.now() < from + hint.unlockAfterMinutes * MINUTE) {
      throw refuse(409, "ctf-hint-not-yet", "[MATN] ctf-hint-not-yet");
    }
    if (!event.unlocks.some((unlock) => unlock.hintId === hint.id)) {
      event.unlocks.push({ hintId: hint.id, cost: hint.cost });
      if (hint.cost > 0) nudge(signedIn(call), event, "scoreboard");
    }
    return { id: hint.id, cost: hint.cost, body: hintText(hint, call.locale) };
  });

  routes.get("/api/v1/ctf/events/{slug}/challenges/{id}/attachments/{attId}", (call) => {
    const file = boardChallenge(call).challenge.attachments.find(
      (item) => item.id === call.params.attId,
    );
    if (!file) throw notFound();
    // As core-api (D-237): whatever was uploaded is a download.
    return new Binary("application/octet-stream", file.bytes, file.name);
  });

  routes.post("/api/v1/ctf/events/{slug}/challenges/{id}/instance", (call) => {
    const user = signedIn(call);
    const { event, challenge } = boardChallenge(call);
    if (!takesFlags(event)) throw refuse(409, "ctf-not-running", "[MATN] ctf-not-running");
    const template = templates.find((item) => item.id === challenge.templateId);
    if (challenge.kind !== "instance" || !template) throw notFound();
    const session = start(user, template, "ctf");
    event.instances += 1;
    return { sessionId: session.id };
  });

  routes.post("/api/v1/ctf/events/{slug}/challenges/{id}/submit", (call) => {
    const user = signedIn(call);
    const { event, challenge } = boardChallenge(call);
    const state = mine(call);
    const typed = ((call.body ?? {}) as Schemas["SubmitFlag"]).flag ?? "";
    if (typed.trim() === "" || typed.length > 512) throw invalid("flag");
    if (!takesFlags(event)) throw refuse(409, "ctf-not-running", "[MATN] ctf-not-running");
    const scorer = myScorer(event);
    if (!scorer) throw refuse(409, "ctf-team-required", "[MATN] ctf-team-required");
    if (event.scorers.find((item) => item.me)?.disqualified) {
      throw refuse(409, "ctf-disqualified", "[MATN] ctf-disqualified");
    }
    if (solvedByMe(event, challenge.id)) {
      throw refuse(409, "ctf-already-solved", "[MATN] ctf-already-solved");
    }
    // The sliding window of a minute; a try over it is not checked and not logged.
    const now = Date.now();
    const recent = (event.tries.get(challenge.id) ?? []).filter((at) => at > now - MINUTE);
    if (recent.length >= TRIES_A_MINUTE) {
      const fail = new Fail(429, "rate-limited");
      fail.headers = {
        "retry-after": String(Math.ceil(((recent[0] ?? now) + MINUTE - now) / 1000)),
      };
      throw fail;
    }
    event.tries.set(challenge.id, [...recent, now]);
    const correct = matches(user, challenge, typed);
    event.submissions.unshift({
      id: randomUUID(),
      at: iso(now),
      user: me(user).name ?? "",
      userId: ME,
      teamId: event.team?.id ?? null,
      challenge: challenge.title,
      challengeId: challenge.id,
      correct,
      length: typed.length,
    });
    if (!correct) {
      if (typed.trim() === dynamicFlag("someone-else", challenge.id)) {
        event.incidents.unshift({
          id: randomUUID(),
          kind: "shared_flag",
          at: iso(now),
          user: me(user).name ?? "",
          userId: ME,
          otherUser: "[ISM] 2",
          otherUserId: id(0xc7d2),
          challenge: challenge.title,
          challengeId: challenge.id,
        });
      }
      // Exactly this and nothing else, whatever was typed.
      return { correct: false };
    }
    const firstBlood = !event.solves.some((solve) => solve.challengeId === challenge.id);
    event.solves.push({ challengeId: challenge.id, scorer, at: now, first: firstBlood });
    nudge(user, event, "scoreboard");
    return { correct: true, firstBlood, pointsAwarded: valueOf(state, event, challenge.id) };
  });

  routes.get("/api/v1/ctf/events/{slug}/scoreboard", (call) => {
    const event = eventOf(call);
    if (event.access !== "everyone" && !event.joined) {
      throw refuse(403, "ctf-not-joined", "[MATN] ctf-not-joined");
    }
    const state = stateAt(event);
    const frozen =
      event.freezeAt !== null &&
      (state === "frozen" || (state === "finished" && !event.scoreboardRevealed));
    const until = frozen && event.freezeAt !== null ? event.freezeAt : Infinity;
    return {
      frozen,
      frozenAt: frozen && event.freezeAt !== null ? iso(event.freezeAt) : null,
      rows: rows(mine(call), event, until)
        .filter((row) => !row.disqualified)
        .map((row) => ({
          rank: row.rank ?? 0,
          name: row.shown,
          kind: row.kind,
          isMe: row.isMe,
          points: row.points,
          solves: row.solves,
          firstBloods: row.firstBloods,
          lastSolveAt: row.lastSolveAt,
        })),
    };
  });

  // ---- Administrators
  const admins = (call: Call) => {
    const user = signedIn(call);
    if (!user.startsWith("admin")) throw new Fail(403, "forbidden");
    return stateOf(user);
  };
  const challengeOf = (call: Call) => {
    const found = admins(call).challenges.find((item) => item.id === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  const adminEventOf = (call: Call) => {
    const found = admins(call).events.find((item) => item.id === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  const touch = <T extends { updatedAt: string }>(item: T) => {
    item.updatedAt = new Date().toISOString();
    return item;
  };
  const answerEvent = (call: Call, event: Event) => adminEvent(admins(call), touch(event));

  routes.get("/api/v1/admin/ctf/challenge-schema", () => ({}));

  routes.get("/api/v1/admin/ctf/challenges", (call) => {
    const state = admins(call);
    return state.challenges.map((challenge) => {
      const view = adminChallenge(challenge);
      return {
        id: view.id,
        slug: view.slug,
        title: view.title,
        kind: view.kind,
        category: view.category,
        difficulty: view.difficulty,
        status: view.status,
        scoring: view.scoring,
        points: view.points,
        flagKind: view.flagKind,
        flagSet: view.flagSet,
        translations: ["uz", ...view.translations.map((item) => item.locale)] as Locale[],
        events: state.events.filter((event) =>
          event.challenges.some((item) => item.id === challenge.id),
        ).length,
        updatedAt: view.updatedAt,
      };
    });
  });

  routes.post("/api/v1/admin/ctf/challenges", (call) => {
    const state = admins(call);
    const draft = call.body as Schemas["ChallengeDraft"];
    if (!draft.title?.trim()) throw invalid("title");
    if (!SLUG.test(draft.slug ?? "")) throw invalid("slug");
    if (state.challenges.some((item) => item.slug === draft.slug)) {
      throw refuse(409, "ctf-slug-taken", "[MATN] ctf-slug-taken");
    }
    if (draft.kind === "instance" && !draft.templateId) throw invalid("templateId");
    const now = new Date().toISOString();
    const challenge: Challenge = {
      id: randomUUID(),
      slug: draft.slug,
      kind: draft.kind,
      category: draft.category,
      difficulty: draft.difficulty,
      status: "draft",
      author: draft.author ?? "",
      tags: draft.tags ?? [],
      title: draft.title.trim(),
      description: draft.description ?? [],
      translations: [],
      scoring: draft.scoring,
      points: draft.points,
      minPoints: draft.minPoints ?? draft.points,
      decay: draft.decay ?? 10,
      flagKind: draft.kind === "instance" ? "dynamic" : "static",
      flag: null,
      flagCaseSensitive: true,
      flagTrim: true,
      templateId: draft.templateId ?? null,
      hints: [],
      attachments: [],
      createdAt: now,
      updatedAt: now,
    };
    if (draft.flag) setFlag(challenge, draft.flag);
    state.challenges.unshift(challenge);
    return adminChallenge(challenge);
  });

  routes.get("/api/v1/admin/ctf/challenges/{id}", (call) => adminChallenge(challengeOf(call)));

  routes.patch("/api/v1/admin/ctf/challenges/{id}", (call) => {
    const challenge = challengeOf(call);
    const { flag, ...patch } = call.body as Schemas["ChallengePatch"];
    if (patch.title !== undefined && patch.title !== null) {
      if (!patch.title.trim()) throw invalid("title");
      challenge.title = patch.title.trim();
    }
    if (patch.description) challenge.description = patch.description as RichNode[];
    if (patch.kind) challenge.kind = patch.kind;
    if (patch.category) challenge.category = patch.category;
    if (patch.difficulty) challenge.difficulty = patch.difficulty;
    if (patch.author !== undefined) challenge.author = patch.author ?? "";
    if (patch.tags) challenge.tags = patch.tags as string[];
    if (patch.templateId !== undefined) challenge.templateId = patch.templateId;
    if (patch.scoring) challenge.scoring = patch.scoring;
    if (typeof patch.points === "number") challenge.points = patch.points;
    if (typeof patch.minPoints === "number") challenge.minPoints = patch.minPoints;
    if (typeof patch.decay === "number") challenge.decay = patch.decay;
    if (challenge.kind === "instance" && !challenge.templateId) throw invalid("templateId");
    if (flag) setFlag(challenge, flag);
    return adminChallenge(touch(challenge));
  });

  routes.put("/api/v1/admin/ctf/challenges/{id}/translations/{locale}", (call) => {
    const challenge = challengeOf(call);
    const { locale } = call.params;
    if (!isLocale(locale) || locale === "uz") throw notFound();
    const body = call.body as Schemas["ChallengeTranslation"];
    if (!body.title?.trim()) throw invalid("title");
    challenge.translations = [
      ...challenge.translations.filter((item) => item.locale !== locale),
      {
        locale,
        title: body.title.trim(),
        description: body.description ?? [],
        updatedAt: new Date().toISOString(),
      },
    ];
    return adminChallenge(touch(challenge));
  });

  routes.put("/api/v1/admin/ctf/challenges/{id}/hints", (call) => {
    const challenge = challengeOf(call);
    const { hints } = call.body as Schemas["HintList"];
    if (hints.some((hint) => !hint.body?.trim() || hint.cost < 0)) throw invalid("hints");
    challenge.hints = hints.map((hint) => ({
      id: hint.id ?? randomUUID(),
      body: hint.body,
      bodyRu: hint.bodyRu ?? null,
      bodyEn: hint.bodyEn ?? null,
      cost: hint.cost,
      unlockAfterMinutes: hint.unlockAfterMinutes ?? null,
    }));
    return adminChallenge(touch(challenge));
  });

  routes.post("/api/v1/admin/ctf/challenges/{id}/attachments", (call) => {
    const challenge = challengeOf(call);
    const name = call.query.get("name")?.trim() ?? "";
    if (!name || /[/\\]/.test(name)) throw invalid("name");
    if (call.bytes.length === 0) throw invalid("body");
    // The fixture's limit is the real one; the tests never send that much (the app refuses first).
    if (call.bytes.length > 20 * 1024 * 1024) throw new Fail(413, "payload-too-large");
    if (name.startsWith("slow")) throw new Fail(504, "timeout", "[MATN] timeout");
    if (challenge.attachments.some((file) => file.name === name)) {
      throw refuse(409, "ctf-attachment-exists", "[MATN] ctf-attachment-exists");
    }
    const file = {
      id: randomUUID(),
      name,
      contentType: "application/octet-stream",
      sizeBytes: call.bytes.length,
      sha256: sha256(call.bytes),
      bytes: call.bytes,
    };
    challenge.attachments.push(file);
    touch(challenge);
    return {
      id: file.id,
      name: file.name,
      contentType: file.contentType,
      sizeBytes: file.sizeBytes,
      sha256: file.sha256,
    };
  });

  routes.delete("/api/v1/admin/ctf/challenges/{id}/attachments/{attId}", (call) => {
    const challenge = challengeOf(call);
    challenge.attachments = challenge.attachments.filter((file) => file.id !== call.params.attId);
    touch(challenge);
  });

  routes.post("/api/v1/admin/ctf/challenges/{id}/status", (call) => {
    const challenge = challengeOf(call);
    const { status } = call.body as Schemas["ChallengeStatusChange"];
    const flagSet = challenge.flagKind === "dynamic" || challenge.flag !== null;
    if (status === "published" && !flagSet) {
      throw refuse(409, "ctf-flag-missing", "[MATN] ctf-flag-missing");
    }
    challenge.status = status;
    return adminChallenge(touch(challenge));
  });

  routes.get("/api/v1/admin/ctf/challenges/{id}/preview", (call) => {
    const asked = call.query.get("locale");
    const locale = isLocale(asked) ? asked : "uz";
    const detail = challengeDetail(signedIn(call), admins(call), challengeOf(call), locale, null);
    // The preview's own language decides the fallback, not the administrator's.
    return { ...detail, locale: detail.locale, previewOf: locale } as Schemas["ChallengeDetail"];
  });

  routes.post("/api/v1/admin/ctf/challenges/import/validate", (call) => {
    admins(call);
    const { errors } = parseYaml((call.body as Schemas["ChallengeSource"]).source ?? "");
    return { valid: errors.length === 0, errors, objects: null };
  });

  routes.post("/api/v1/admin/ctf/challenges/import", (call) => {
    const state = admins(call);
    const { errors, values, flag } = parseYaml(
      (call.body as Schemas["ChallengeSource"]).source ?? "",
    );
    if (errors.length > 0) throw new Fail(422, "validation", "The file is not valid");
    const now = new Date().toISOString();
    const known = state.challenges.find(
      (item) => item.id === values.get("id") || item.slug === values.get("slug"),
    );
    const challenge: Challenge = known ?? {
      ...(seedChallenges()[3] as Challenge),
      id: values.get("id") ?? randomUUID(),
      createdAt: now,
    };
    Object.assign(challenge, {
      slug: values.get("slug"),
      kind: values.get("kind"),
      category: values.get("category"),
      difficulty: values.get("difficulty"),
      title: values.get("title"),
      scoring: values.get("scoring"),
      points: Number(values.get("points")),
      updatedAt: now,
    });
    const kind = flag.get("kind") as Schemas["FlagKind"] | undefined;
    const value = flag.get("value");
    if (kind && (value || kind === "dynamic")) setFlag(challenge, { kind, value });
    if (!known) state.challenges.unshift(challenge);
    return adminChallenge(challenge);
  });

  routes.get("/api/v1/admin/ctf/challenges/{id}/export", (call) => {
    const challenge = challengeOf(call);
    return { fileName: `${challenge.slug}.yaml`, source: yamlOf(challenge) };
  });

  routes.get("/api/v1/admin/ctf/events", (call) => {
    const state = admins(call);
    return state.events.map((event) => adminEvent(state, event));
  });

  const times = (body: { startsAt?: string | null; endsAt?: string | null }, event?: Event) => {
    const startsAt = body.startsAt ? Date.parse(body.startsAt) : (event?.startsAt ?? NaN);
    const endsAt = body.endsAt ? Date.parse(body.endsAt) : (event?.endsAt ?? NaN);
    if (Number.isNaN(startsAt)) throw invalid("startsAt");
    if (Number.isNaN(endsAt) || endsAt <= startsAt) throw invalid("endsAt");
    return { startsAt, endsAt };
  };

  routes.post("/api/v1/admin/ctf/events", (call) => {
    const state = admins(call);
    const draft = call.body as Schemas["EventDraft"];
    if (!draft.title?.trim()) throw invalid("title");
    if (!SLUG.test(draft.slug ?? "") || draft.slug === "competitions") throw invalid("slug");
    if (state.events.some((item) => item.slug === draft.slug)) {
      throw refuse(409, "ctf-slug-taken", "[MATN] ctf-slug-taken");
    }
    const now = new Date().toISOString();
    const event: Event = {
      id: randomUUID(),
      slug: draft.slug,
      title: draft.title.trim(),
      titleRu: draft.titleRu ?? null,
      titleEn: draft.titleEn ?? null,
      description: (draft.description as RichNode[] | null | undefined) ?? null,
      ...times(draft),
      freezeAt: draft.freezeAt ? Date.parse(draft.freezeAt) : null,
      access: draft.access,
      classId: draft.classId ?? null,
      inviteCode: null,
      mode: draft.mode,
      maxTeamSize: draft.maxTeamSize ?? null,
      published: false,
      writeupsOpen: false,
      scoreboardRevealed: false,
      challenges: [],
      extraHints: [],
      joined: false,
      team: null,
      scorers: [],
      solves: [],
      unlocks: [],
      submissions: [],
      incidents: [],
      instances: 0,
      tries: new Map(),
      createdAt: now,
      updatedAt: now,
    };
    state.events.unshift(event);
    return adminEvent(state, event);
  });

  routes.get("/api/v1/admin/ctf/events/{id}", (call) =>
    adminEvent(admins(call), adminEventOf(call)),
  );

  routes.patch("/api/v1/admin/ctf/events/{id}", (call) => {
    const event = adminEventOf(call);
    const patch = call.body as Schemas["EventPatch"];
    if (patch.title !== undefined && patch.title !== null) {
      if (!patch.title.trim()) throw invalid("title");
      event.title = patch.title.trim();
    }
    if (patch.titleRu !== undefined) event.titleRu = patch.titleRu;
    if (patch.titleEn !== undefined) event.titleEn = patch.titleEn;
    if (patch.description !== undefined) event.description = patch.description as RichNode[] | null;
    if (patch.startsAt && started(event)) {
      throw refuse(409, "ctf-event-started", "[MATN] ctf-event-started");
    }
    Object.assign(event, times(patch, event));
    if (patch.freezeAt !== undefined) {
      event.freezeAt = patch.freezeAt ? Date.parse(patch.freezeAt) : null;
    }
    if (patch.access) event.access = patch.access;
    if (patch.classId !== undefined) event.classId = patch.classId;
    if (patch.mode) event.mode = patch.mode;
    if (patch.maxTeamSize !== undefined) event.maxTeamSize = patch.maxTeamSize;
    if (typeof patch.scoreboardRevealed === "boolean") {
      event.scoreboardRevealed = patch.scoreboardRevealed;
    }
    nudge(signedIn(call), event, "event");
    return answerEvent(call, event);
  });

  routes.put("/api/v1/admin/ctf/events/{id}/challenges", (call) => {
    const state = admins(call);
    const event = adminEventOf(call);
    const { challengeIds } = call.body as Schemas["EventChallengeList"];
    for (const challengeId of challengeIds) {
      const challenge = state.challenges.find((item) => item.id === challengeId);
      if (!challenge) throw invalid("challengeIds");
      const kept = event.challenges.some((item) => item.id === challengeId);
      if (challenge.status !== "published" && !kept) {
        throw refuse(409, "ctf-challenge-unpublished", "[MATN] ctf-challenge-unpublished");
      }
    }
    event.challenges = challengeIds.map((challengeId) => ({
      id: challengeId,
      hidden: event.challenges.find((item) => item.id === challengeId)?.hidden ?? false,
    }));
    return answerEvent(call, event);
  });

  routes.post("/api/v1/admin/ctf/events/{id}/publish", (call) => {
    const event = adminEventOf(call);
    if (event.challenges.length === 0) {
      throw refuse(409, "ctf-event-empty", "[MATN] ctf-event-empty");
    }
    if (event.access === "invite" && event.inviteCode === null) {
      throw refuse(409, "ctf-invite-missing", "[MATN] ctf-invite-missing");
    }
    event.published = true;
    return answerEvent(call, event);
  });

  routes.post("/api/v1/admin/ctf/events/{id}/unpublish", (call) => {
    const event = adminEventOf(call);
    if (started(event)) throw refuse(409, "ctf-event-started", "[MATN] ctf-event-started");
    event.published = false;
    return answerEvent(call, event);
  });

  routes.post("/api/v1/admin/ctf/events/{id}/invite-code", (call) => {
    const event = adminEventOf(call);
    event.inviteCode = `INV-${randomUUID().slice(0, 13).toUpperCase()}`;
    touch(event);
    return { inviteCode: event.inviteCode };
  });

  routes.get("/api/v1/admin/ctf/events/{id}/monitor", (call) => {
    const state = admins(call);
    const event = adminEventOf(call);
    return {
      state: stateAt(event),
      participants: event.scorers.length,
      instancesStarted: event.instances,
      challenges: event.challenges.flatMap((item) => {
        const challenge = state.challenges.find((found) => found.id === item.id);
        if (!challenge) return [];
        const tries = event.submissions.filter((row) => row.challengeId === item.id);
        const wrong = tries.filter((row) => !row.correct).length;
        return [
          {
            id: item.id,
            title: challenge.title,
            hidden: item.hidden,
            solves: counted(event).filter((solve) => solve.challengeId === item.id).length,
            wrong,
            wrongRate: tries.length ? wrong / tries.length : 0,
          },
        ];
      }),
      recentSubmissions: event.submissions.slice(0, 10),
      incidents: event.incidents,
    };
  });

  routes.get("/api/v1/admin/ctf/events/{id}/scoreboard", (call) => {
    const event = adminEventOf(call);
    return {
      state: stateAt(event),
      rows: rows(admins(call), event).map(({ isMe: _me, shown: _shown, ...row }) => row),
    };
  });

  routes.get("/api/v1/admin/ctf/events/{id}/submissions", (call) => {
    const event = adminEventOf(call);
    const from = Number(call.query.get("cursor") ?? 0) || 0;
    const limit = Math.min(Number(call.query.get("limit") ?? 50) || 50, 50);
    const items = event.submissions.slice(from, from + limit);
    const more = from + limit < event.submissions.length;
    return { items, nextCursor: more ? String(from + limit) : null };
  });

  routes.post("/api/v1/admin/ctf/events/{id}/challenges/{cid}/hide", (call) => {
    const event = adminEventOf(call);
    const entry = event.challenges.find((item) => item.id === call.params.cid);
    if (!entry) throw notFound();
    entry.hidden = (call.body as Schemas["HideChallenge"]).hidden;
    nudge(signedIn(call), event, "event");
    return answerEvent(call, event);
  });

  routes.post("/api/v1/admin/ctf/events/{id}/challenges/{cid}/hints", (call) => {
    const event = adminEventOf(call);
    const draft = call.body as Schemas["HintDraft"];
    if (!event.challenges.some((item) => item.id === call.params.cid)) throw notFound();
    if (!draft.body?.trim()) throw invalid("body");
    const hint: Hint = {
      id: randomUUID(),
      body: draft.body,
      bodyRu: draft.bodyRu ?? null,
      bodyEn: draft.bodyEn ?? null,
      cost: draft.cost,
      unlockAfterMinutes: draft.unlockAfterMinutes ?? null,
      eventId: event.id,
      addedAt: Date.now(),
    };
    event.extraHints.push(hint);
    nudge(signedIn(call), event, "event");
    return {
      id: hint.id,
      body: hint.body,
      bodyRu: hint.bodyRu,
      bodyEn: hint.bodyEn,
      cost: hint.cost,
      unlockAfterMinutes: hint.unlockAfterMinutes,
    };
  });

  routes.post("/api/v1/admin/ctf/events/{id}/extend", (call) => {
    const event = adminEventOf(call);
    const endsAt = Date.parse((call.body as Schemas["ExtendEvent"]).endsAt);
    if (Number.isNaN(endsAt) || endsAt <= event.endsAt) throw invalid("endsAt");
    event.endsAt = endsAt;
    nudge(signedIn(call), event, "event");
    return answerEvent(call, event);
  });

  const scorerOf = (call: Call) => {
    const { userId, teamId } = call.body as Schemas["Reinstate"];
    const found = adminEventOf(call).scorers.find((item) => item.id === (teamId ?? userId));
    if (!found) throw notFound();
    return found;
  };

  routes.post("/api/v1/admin/ctf/events/{id}/disqualify", (call) => {
    const reason = (call.body as Schemas["Disqualify"]).reason?.trim();
    if (!reason) throw invalid("reason");
    scorerOf(call).disqualified = reason;
    nudge(signedIn(call), adminEventOf(call), "scoreboard");
  });

  routes.post("/api/v1/admin/ctf/events/{id}/reinstate", (call) => {
    scorerOf(call).disqualified = null;
    nudge(signedIn(call), adminEventOf(call), "scoreboard");
  });

  routes.post("/api/v1/admin/ctf/events/{id}/writeups", (call) => {
    const event = adminEventOf(call);
    event.writeupsOpen = (call.body as Schemas["Writeups"]).open;
    return answerEvent(call, event);
  });
}

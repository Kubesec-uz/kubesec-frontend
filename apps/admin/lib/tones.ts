import type { Schemas } from "@kubesec/api-client";

/** Badge colours per API value (Admin*.dc.html). */
export const planTone = { pro: "blue", free: "muted", team: "blue" } as const satisfies Record<
  Schemas["Plan"],
  string
>;
export const userStatusTone = {
  active: "green",
  blocked: "danger",
  invited: "warning",
} as const satisfies Record<Schemas["AccountStatus"], string>;
/** An invite code of the closed beta (step 22). */
export const inviteTone = {
  active: "green",
  used_up: "muted",
  expired: "muted",
  revoked: "danger",
} as const satisfies Record<Schemas["InviteCodeStatus"], string>;
export const contentStatusTone = {
  published: "green",
  draft: "muted",
  review: "blue",
} as const satisfies Record<Schemas["ContentStatus"], string>;
export const articleStatusTone = {
  published: "green",
  scheduled: "blue",
  draft: "muted",
} as const satisfies Record<Schemas["ArticleStatus"], string>;
/** A page in one language; a revision in the history adds `superseded`. */
export const pageStateTone = {
  published: "green",
  draft: "blue",
  missing: "muted",
  superseded: "muted",
} as const satisfies Record<Schemas["PageLocaleState"] | Schemas["PageRevisionState"], string>;
/** A lesson or docs page in one language (step 21); a revision in the history adds `superseded`. */
export const contentStateTone = {
  published: "green",
  submitted: "warning",
  draft: "blue",
  missing: "muted",
  superseded: "muted",
} as const satisfies Record<Schemas["LocaleState"] | Schemas["RevisionState"], string>;
/** A visual lesson (step 21): the tones live with its editor, which web shares. */
export { visualStateTone } from "@kubesec/visual-editor/logic";
export const lessonKindTone = {
  video: "muted",
  text: "muted",
  lab: "green",
  quiz: "warning",
  visual: "blue",
} as const satisfies Record<Schemas["LessonKind"], string>;
export const orderTone = {
  paid: "green",
  pending: "warning",
  cancelled: "danger",
  refunded: "muted",
} as const satisfies Record<Schemas["OrderStatus"], string>;
export const refundTone = {
  requested: "warning",
  done: "green",
  failed: "danger",
} as const satisfies Record<Schemas["RefundStatus"], string>;
export const exportTone = {
  queued: "muted",
  running: "blue",
  done: "green",
  failed: "danger",
} as const satisfies Record<Schemas["ExportStatus"], string>;
export const eventTone = {
  payment: "green",
  lab: "warning",
  content: "blue",
} as const satisfies Record<Schemas["RecentKind"], string>;

/** Levels 1–3; the API never sends others. */
export const levelTone = (level: number) =>
  level <= 1 ? "green" : level === 2 ? "warning" : "danger";

export const LEVELS = ["1", "2", "3"] as const;
export const levelKey = (level: number) => LEVELS[Math.min(3, Math.max(1, level)) - 1] ?? "1";

/** Lab template versions (AdminLabs.dc.html: Faol green, Test qilinmoqda amber, Oʻchirilgan grey). */
export const templateStatusTone = {
  published: "green",
  testing: "warning",
  draft: "blue",
  disabled: "muted",
} as const satisfies Record<Schemas["TemplateStatus"], string>;
export const sessionStateTone = {
  queued: "muted",
  provisioning: "blue",
  ready: "green",
  checking: "blue",
  passed: "green",
  failed: "warning",
  expired: "muted",
  stopped: "muted",
  error: "danger",
} as const satisfies Record<Schemas["SessionState"], string>;

/** CTF (step 20): a challenge's status, an event's state (derived by the API), a difficulty. */
export const challengeStatusTone = {
  draft: "muted",
  published: "green",
  archived: "warning",
} as const satisfies Record<Schemas["ChallengeStatus"], string>;
export const eventStateTone = {
  draft: "muted",
  scheduled: "blue",
  running: "green",
  frozen: "warning",
  finished: "muted",
} as const satisfies Record<Schemas["EventState"], string>;
export const challengeDifficultyTone = {
  easy: "green",
  medium: "blue",
  hard: "warning",
  insane: "danger",
} as const satisfies Record<Schemas["ChallengeDifficulty"], string>;
/** A message of the feedback button (step 22). */
export const feedbackTone = {
  open: "warning",
  done: "green",
} as const satisfies Record<Schemas["FeedbackStatus"], string>;

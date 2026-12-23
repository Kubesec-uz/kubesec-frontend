import type { Schemas } from "@kubesec/api-client";

type Tone = "blue" | "green" | "warning" | "danger" | "muted";

/** The badge of an event's state (step 20 contract 3.6; `draft` never reaches a learner). */
export const EVENT_STATE_TONE = {
  draft: "muted",
  scheduled: "blue",
  running: "green",
  frozen: "warning",
  finished: "muted",
} as const satisfies Record<Schemas["EventState"], Tone>;

export const DIFFICULTY_TONE = {
  easy: "green",
  medium: "blue",
  hard: "warning",
  insane: "danger",
} as const satisfies Record<Schemas["ChallengeDifficulty"], Tone>;

/** The board's order of categories, as the API lists them. */
export const CATEGORIES = [
  "web",
  "crypto",
  "forensics",
  "pwn",
  "reverse",
  "osint",
  "k8s",
  "linux",
  "misc",
] as const satisfies readonly Schemas["Category"][];

/** Challenges can be read once the event has started; before, there is only the event's card. */
export const hasStarted = (state: Schemas["EventState"]) =>
  state === "running" || state === "frozen" || state === "finished";

/** Flags are taken while the event runs (the freeze only stops the board). */
export const takesFlags = (state: Schemas["EventState"]) =>
  state === "running" || state === "frozen";

/**
 * The event a card points at: the one that runs now, else the next one to start. Finished events
 * are never "next".
 */
export function nextEvent<E extends Pick<Schemas["EventCard"], "state" | "startsAt">>(
  events: readonly E[],
): E | null {
  const live = events.find((event) => takesFlags(event.state));
  if (live) return live;
  const scheduled = events
    .filter((event) => event.state === "scheduled")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return scheduled[0] ?? null;
}

/** A lab session that is still there to open (its states before the end). */
const LIVE_SESSION: readonly Schemas["SessionState"][] = [
  "queued",
  "provisioning",
  "ready",
  "checking",
  "passed",
  "failed",
];

/** The id of the challenge's instance when it is still alive, else `null`. */
export function liveInstance(instance: Schemas["InstanceView"] | null | undefined): string | null {
  if (!instance?.sessionId || !instance.state) return null;
  return LIVE_SESSION.includes(instance.state) ? instance.sessionId : null;
}

/** "1.4 MB", "12 KB", "300 B": a file's size for people (binary units, one decimal at most). */
export function fileSize(bytes: number): { value: number; unit: "b" | "kb" | "mb" } {
  if (bytes < 1024) return { value: bytes, unit: "b" };
  if (bytes < 1024 * 1024) return { value: Math.round(bytes / 1024), unit: "kb" };
  return { value: Math.round((bytes / (1024 * 1024)) * 10) / 10, unit: "mb" };
}

/** Seconds to wait after a 429, from its `Retry-After` (seconds); one minute when it has none. */
export function retryAfterSeconds(header: string | null): number {
  const seconds = Number(header);
  return header && Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
}

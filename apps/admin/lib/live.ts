import type { Schemas } from "@kubesec/api-client";

export type LiveFilter = "all" | "live" | "scheduled" | "recordings";
export const LIVE_FILTERS: LiveFilter[] = ["all", "live", "scheduled", "recordings"];

/** Badge colours of a lesson's state. */
export const liveTone = {
  live: "danger",
  scheduled: "blue",
  ended: "warning",
  recording_ready: "green",
  cancelled: "muted",
} as const satisfies Record<Schemas["LectureState"], string>;

type Teacher = Schemas["AdminTeacher"];

/** The picker's options: the chosen teacher stays first while a search shows other people. */
export function teacherOptions(chosen: Teacher | null, found: Teacher[]): Teacher[] {
  if (!chosen || found.some(({ id }) => id === chosen.id)) return found;
  return [chosen, ...found];
}

/** The next page after the shown ones; nobody is listed twice. */
export function appendTeachers(shown: Teacher[], next: Teacher[]): Teacher[] {
  const ids = new Set(shown.map(({ id }) => id));
  return [...shown, ...next.filter(({ id }) => !ids.has(id))];
}

/** Why Google or the account refused connecting the channel (backend `Refusal`, D-219). */
const YOUTUBE_REFUSALS = {
  code: "code",
  scope: "scope",
  "no-refresh-token": "noRefreshToken",
  "no-channel": "noChannel",
  api: "api",
} as const;

const YOUTUBE_OUTCOMES = ["connected", "denied", "expired", "unavailable", "failed"] as const;

/** How connecting the channel ended: its message key under `live.youtube`. */
export type YoutubeReturn =
  | (typeof YOUTUBE_OUTCOMES)[number]
  | `refused.${(typeof YOUTUBE_REFUSALS)[keyof typeof YOUTUBE_REFUSALS]}`;

/**
 * Reads `?youtube=&reason=`, where core-api's callback sends the admin back after Google (D-219).
 * A refusal without a known reason is "failed"; anything else is no return.
 */
export function parseYoutubeReturn(
  outcome: string | undefined,
  reason: string | undefined,
): YoutubeReturn | null {
  if (outcome === "refused") {
    const known = Object.entries(YOUTUBE_REFUSALS).find(([name]) => name === reason);
    return known ? `refused.${known[1]}` : "failed";
  }
  return YOUTUBE_OUTCOMES.find((name) => name === outcome) ?? null;
}

/** Reads `?filter=`; anything else is "all". */
export const parseLiveFilter = (value: string | undefined): LiveFilter =>
  LIVE_FILTERS.find((filter) => filter === value) ?? "all";

/** The table's rows by the filter pills and the search (lesson or class name, any case). */
export function filterLessons(
  lessons: Schemas["AdminLiveLesson"][],
  filter: LiveFilter,
  query: string,
): Schemas["AdminLiveLesson"][] {
  const needle = query.trim().toLocaleLowerCase();
  const state: Partial<Record<LiveFilter, Schemas["LectureState"]>> = {
    live: "live",
    scheduled: "scheduled",
    recordings: "recording_ready",
  };
  return lessons
    .filter((lesson) => filter === "all" || lesson.state === state[filter])
    .filter(
      (lesson) =>
        !needle ||
        lesson.title.toLocaleLowerCase().includes(needle) ||
        (lesson.className ?? "").toLocaleLowerCase().includes(needle),
    );
}

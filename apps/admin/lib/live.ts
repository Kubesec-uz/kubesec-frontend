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

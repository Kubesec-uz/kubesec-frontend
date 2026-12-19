import type { Schemas } from "@kubesec/api-client";
import { isoDay } from "@kubesec/api-client/format";

export type Lesson = Schemas["LiveLesson"];

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "09:05" in Tashkent. */
export const formatTime = (time: string | Date) => timeFormat.format(new Date(time));

/** Where the player is: the states of the LiveStates board. */
export type Phase =
  | "scheduled" // countdown + reminder
  | "waiting" // the time has come, the teacher is not on air yet
  | "live"
  | "preparing" // ended, the recording is not there yet
  | "recording"
  | "cancelled";

export function phaseOf(lesson: Pick<Lesson, "state" | "startsAt">, now: number): Phase {
  switch (lesson.state) {
    case "live":
      return "live";
    case "ended":
      return "preparing";
    case "recording_ready":
      return "recording";
    case "cancelled":
      return "cancelled";
    case "scheduled":
      return Date.parse(lesson.startsAt) <= now ? "waiting" : "scheduled";
  }
}

/** The lesson ends at its planned time even when the teacher forgets to end it (for the "now" list). */
export const endsAt = (lesson: Pick<Lesson, "startsAt" | "durationMin">) =>
  Date.parse(lesson.startsAt) + lesson.durationMin * 60_000;

/** Seconds until `startsAt`, never negative. */
export const secondsUntil = (startsAt: string, now: number) =>
  Math.max(0, Math.ceil((Date.parse(startsAt) - now) / 1000));

export type DayGroup<T> = { day: string; relative: "today" | "tomorrow" | null; items: T[] };

const DAY = 24 * 60 * 60 * 1000;

/** Lessons grouped by their day in Tashkent, earliest day first, each day earliest lesson first. */
export function groupByDay<T extends { startsAt: string }>(items: T[], now: Date): DayGroup<T>[] {
  const today = isoDay(now);
  const tomorrow = isoDay(new Date(now.getTime() + DAY));
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
    const day = isoDay(item.startsAt);
    groups.set(day, [...(groups.get(day) ?? []), item]);
  }
  return [...groups].map(([day, list]) => ({
    day,
    relative: day === today ? "today" : day === tomorrow ? "tomorrow" : null,
    items: list,
  }));
}

/** The embed address of a YouTube recording; other recording addresses open in their own tab. */
export function recordingEmbed(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { hostname, pathname, searchParams } = new URL(url);
    const host = hostname.replace(/^www\./, "");
    const id =
      host === "youtu.be"
        ? pathname.slice(1)
        : host === "youtube.com" || host === "youtube-nocookie.com"
          ? pathname.startsWith("/embed/")
            ? pathname.slice(7)
            : searchParams.get("v")
          : null;
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

/** The lesson being on air now, or the one that starts first; `null` when there is none. */
export const onAir = (lessons: Lesson[]) => lessons.find(({ state }) => state === "live") ?? null;

/** The server's clock for a page that ticks on: its first render must match on both sides. */
export const serverTime = () => Date.now();

/** Why a join link sent the browser back (`/live/[id]?join=…`, set by `GET /live/{id}/room`). */
export const JOIN_ERRORS = ["expired", "denied", "ended", "unavailable"] as const;
export type JoinError = (typeof JOIN_ERRORS)[number];

export const parseJoinError = (value: string | string[] | undefined): JoinError | null =>
  JOIN_ERRORS.find((reason) => reason === value) ?? null;

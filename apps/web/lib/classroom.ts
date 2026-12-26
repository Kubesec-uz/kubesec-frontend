import type { Schemas } from "@kubesec/api-client";
import { learnItemHref, routes } from "./routes";

export type AssignmentStatus = Schemas["AssignmentStatus"];
export type AssignmentTarget = Schemas["AssignmentTarget"];

/** Badge tone of a status ("done" green, "late" amber, "overdue" red, "pending" grey). */
export const statusTone = {
  done: "green",
  late: "warning",
  pending: "muted",
  overdue: "danger",
} as const satisfies Record<AssignmentStatus, string>;

export type TargetBadge = {
  /** Key of `classes.kind` in the messages. */
  key: "course" | "video" | "text" | "lab" | "quiz" | "lesson";
  tone: "blue" | "green" | "warning" | "muted";
};

/** The badge of an assignment: a course, or the lesson's own kind (D-71). */
export function targetBadge({ kind, lessonKind }: Pick<AssignmentTarget, "kind" | "lessonKind">) {
  if (kind === "course") return { key: "course", tone: "green" } satisfies TargetBadge;
  // A lab of the catalogue and a quiz lesson named as such (step 21): their own badges.
  if (kind === "lab") return { key: "lab", tone: "blue" } satisfies TargetBadge;
  if (kind === "quiz") return { key: "quiz", tone: "warning" } satisfies TargetBadge;
  switch (lessonKind) {
    case "lab":
      return { key: "lab", tone: "blue" } satisfies TargetBadge;
    case "quiz":
      return { key: "quiz", tone: "warning" } satisfies TargetBadge;
    case "video":
      return { key: "video", tone: "muted" } satisfies TargetBadge;
    case "text":
      return { key: "text", tone: "muted" } satisfies TargetBadge;
    default:
      return { key: "lesson", tone: "muted" } satisfies TargetBadge;
  }
}

export type FeedEntry =
  | { type: "announcement"; id: string; at: string; announcement: Schemas["Announcement"] }
  | { type: "assignment"; id: string; at: string; assignment: Schemas["Assignment"] }
  | { type: "live"; id: string; at: string; lesson: Schemas["LiveLesson"] };

/**
 * The class page's feed (D-72): the feed's announcements and assignment posts and the class's
 * live lessons (by their start), newest first. Cancelled lessons are left out.
 */
export function mergeFeed(
  items: Schemas["FeedItem"][],
  lessons: Schemas["LiveLesson"][],
): FeedEntry[] {
  const posts = items.flatMap((item): FeedEntry[] => {
    if (item.kind === "announcement" && item.announcement) {
      return [
        { type: "announcement", id: item.id, at: item.createdAt, announcement: item.announcement },
      ];
    }
    if (item.kind === "assignment" && item.assignment) {
      return [{ type: "assignment", id: item.id, at: item.createdAt, assignment: item.assignment }];
    }
    return [];
  });
  const live = lessons
    .filter((lesson) => lesson.state !== "cancelled")
    .map((lesson): FeedEntry => ({ type: "live", id: lesson.id, at: lesson.startsAt, lesson }));
  return [...posts, ...live].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** Assignments the student still has to do, the nearest deadline first (those without one last). */
export function upcomingDeadlines(assignments: Schemas["Assignment"][]) {
  const open = assignments.filter(
    ({ myStatus }) => myStatus === "pending" || myStatus === "overdue",
  );
  const due = (a: Schemas["Assignment"]) => (a.dueAt ? Date.parse(a.dueAt) : Infinity);
  return [...open].sort((a, b) => due(a) - due(b));
}

export type GradeFilter = "all" | "late" | "missing";

/** Gradebook rows by name (case-insensitive) and by what is wrong in the row. */
export function filterGradebook(
  rows: Schemas["GradebookRow"][],
  query: string,
  filter: GradeFilter,
) {
  const needle = query.trim().toLocaleLowerCase();
  return rows.filter((row) => {
    if (needle && !(row.name ?? "").toLocaleLowerCase().includes(needle)) return false;
    if (filter === "late") return row.cells.some(({ status }) => status === "late");
    if (filter === "missing") {
      return row.cells.some(({ status }) => status === "pending" || status === "overdue");
    }
    return true;
  });
}

/** What the invite link of a class is: the address of the page that shows `code`. */
export const inviteHref = (origin: string, code: string) => `${origin}/join/${code}`;

/** Codes are typed as people read them: upper case, without spaces and dashes. */
export const normalizeCode = (value: string) => value.replace(/[\s-]+/g, "").toUpperCase();

/** "Aziza Namuna" → "AN". */
export const initials = (name: string | null | undefined) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

/** `datetime-local` has no zone: the learner means Tashkent time (UTC+5). */
export const tashkentTime = (value: string): string | null =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+05:00` : null;

/**
 * Where a student opens an assignment: the lesson itself (labs on their own screen), the lab
 * catalogue for an assigned lab, or the course. `null` when the course or lesson is gone.
 */
export function assignmentHref(
  target: Pick<AssignmentTarget, "kind" | "courseSlug" | "lessonSlug" | "lessonKind">,
): string | null {
  // A lab of the catalogue belongs to no course: it is started from the lab catalogue.
  if (target.kind === "lab") return routes.play;
  if (!target.courseSlug) return null;
  if (target.kind === "course") return `${routes.learn}/${target.courseSlug}`;
  if (!target.lessonSlug) return null;
  return learnItemHref(target.courseSlug, {
    slug: target.lessonSlug,
    kind: target.lessonKind ?? "",
  });
}

/** What an assignment points at (backend D-256): a lab's `targetId` is its template id. */
export const TARGET_KINDS = ["lesson", "course", "quiz", "lab"] as const;
export type TargetKind = (typeof TARGET_KINDS)[number];
export const isTargetKind = (value: string): value is TargetKind =>
  (TARGET_KINDS as readonly string[]).includes(value);

/** Where a lesson of the class's progress stands for one student. */
export function lessonState(lesson: {
  done: boolean;
  lastActivityAt?: string | null;
}): "done" | "started" | "notStarted" {
  if (lesson.done) return "done";
  return lesson.lastActivityAt ? "started" : "notStarted";
}

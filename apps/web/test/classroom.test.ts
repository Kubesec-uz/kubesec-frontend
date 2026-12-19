import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import {
  assignmentHref,
  filterGradebook,
  initials,
  mergeFeed,
  normalizeCode,
  statusTone,
  tashkentTime,
  targetBadge,
  upcomingDeadlines,
} from "../lib/classroom";

const person = { id: "u1", name: "Ali" };
const lesson = (id: string, startsAt: string, state: Schemas["LectureState"]) =>
  ({ id, startsAt, state }) as Schemas["LiveLesson"];

describe("assignment status", () => {
  it("has a tone for every status", () => {
    expect(statusTone).toEqual({
      done: "green",
      late: "warning",
      pending: "muted",
      overdue: "danger",
    });
  });

  it("shows the lesson kind as the badge of a lesson, a course as itself", () => {
    expect(targetBadge({ kind: "course" }).key).toBe("course");
    expect(targetBadge({ kind: "lesson", lessonKind: "lab" })).toEqual({
      key: "lab",
      tone: "blue",
    });
    expect(targetBadge({ kind: "lesson", lessonKind: "quiz" }).key).toBe("quiz");
    expect(targetBadge({ kind: "lesson", lessonKind: "video" }).key).toBe("video");
    expect(targetBadge({ kind: "lesson", lessonKind: "text" }).key).toBe("text");
    expect(targetBadge({ kind: "lesson", lessonKind: null }).key).toBe("lesson");
  });
});

describe("feed", () => {
  const announcement = { id: "a", body: "x", author: person } as Schemas["Announcement"];
  const assignment = { id: "s" } as Schemas["Assignment"];

  it("merges posts and live lessons by date, newest first, without cancelled lessons", () => {
    const entries = mergeFeed(
      [
        { id: "f1", kind: "announcement", createdAt: "2026-12-10T08:00:00Z", announcement },
        { id: "f2", kind: "assignment", createdAt: "2026-12-12T08:00:00Z", assignment },
        { id: "f3", kind: "assignment", createdAt: "2026-12-13T08:00:00Z", assignment: null },
      ],
      [
        lesson("l1", "2026-12-11T09:00:00Z", "ended"),
        lesson("l2", "2026-12-20T09:00:00Z", "scheduled"),
        lesson("l3", "2026-12-14T09:00:00Z", "cancelled"),
      ],
    );
    expect(entries.map(({ type, id }) => `${type}:${id}`)).toEqual([
      "live:l2",
      "assignment:f2",
      "live:l1",
      "announcement:f1",
    ]);
  });
});

describe("deadlines", () => {
  it("lists what is open, nearest first, undated last", () => {
    const a = (id: string, myStatus: Schemas["AssignmentStatus"], dueAt?: string) =>
      ({ id, myStatus, dueAt }) as Schemas["Assignment"];
    expect(
      upcomingDeadlines([
        a("none", "pending"),
        a("late", "pending", "2026-12-20T00:00:00Z"),
        a("done", "done", "2026-12-01T00:00:00Z"),
        a("soon", "overdue", "2026-12-10T00:00:00Z"),
      ]).map(({ id }) => id),
    ).toEqual(["soon", "late", "none"]);
  });
});

describe("gradebook filter", () => {
  const row = (name: string, ...statuses: Schemas["AssignmentStatus"][]) =>
    ({
      name,
      userId: name,
      progressPercent: 0,
      cells: statuses.map((status, i) => ({ assignmentId: String(i), status })),
    }) as Schemas["GradebookRow"];
  const rows = [
    row("Aziza", "done", "done"),
    row("Bobur", "done", "late"),
    row("Dilnoza", "pending"),
  ];

  it("searches by name without case", () => {
    expect(filterGradebook(rows, " bob", "all").map((r) => r.name)).toEqual(["Bobur"]);
  });

  it("filters the late and the missing", () => {
    expect(filterGradebook(rows, "", "late").map((r) => r.name)).toEqual(["Bobur"]);
    expect(filterGradebook(rows, "", "missing").map((r) => r.name)).toEqual(["Dilnoza"]);
    expect(filterGradebook(rows, "", "all")).toHaveLength(3);
  });
});

describe("codes and names", () => {
  it("reads a code as the API does", () => {
    expect(normalizeCode(" ab12-cd 34 ")).toBe("AB12CD34");
  });

  it("makes initials", () => {
    expect(initials("Aziza Namuna Qizi")).toBe("AN");
    expect(initials(null)).toBe("?");
  });
});

describe("form dates", () => {
  it("reads a datetime-local value as Tashkent time", () => {
    expect(tashkentTime("2026-12-20T18:30")).toBe("2026-12-20T18:30:00+05:00");
    expect(new Date(tashkentTime("2026-12-20T18:30")!).toISOString()).toBe(
      "2026-12-20T13:30:00.000Z",
    );
    expect(tashkentTime("")).toBeNull();
    expect(tashkentTime("20.12.2026")).toBeNull();
  });
});

describe("assignment links", () => {
  const lesson = {
    kind: "lesson",
    courseSlug: "pss",
    lessonSlug: "intro",
    lessonKind: "video",
  } as const;

  it("open the lesson, a lab on its own screen, or the course", () => {
    expect(assignmentHref(lesson)).toBe("/learn/pss/intro");
    expect(assignmentHref({ ...lesson, lessonKind: "lab" })).toBe("/learn/pss/lab/intro");
    expect(
      assignmentHref({ kind: "course", courseSlug: "pss", lessonSlug: null, lessonKind: null }),
    ).toBe("/learn/pss");
  });

  it("are missing when the course or the lesson is gone", () => {
    expect(assignmentHref({ ...lesson, courseSlug: null })).toBeNull();
    expect(assignmentHref({ ...lesson, lessonSlug: null })).toBeNull();
  });
});

import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import {
  appendTeachers,
  filterLessons,
  liveTone,
  parseLiveFilter,
  parseYoutubeReturn,
  teacherOptions,
} from "../lib/live";

const lesson = (title: string, state: Schemas["LectureState"], className: string | null = null) =>
  ({ title, state, className }) as Schemas["AdminLiveLesson"];

const lessons = [
  lesson("Tarmoq hujumlari", "live", "Kiberxavfsizlik"),
  lesson("Trivy bilan skanerlash", "scheduled", "Kubernetes"),
  lesson("RBAC", "recording_ready", "Kubernetes"),
  lesson("TCP/IP", "cancelled"),
];

describe("admin live list", () => {
  it("filters by state", () => {
    expect(filterLessons(lessons, "all", "")).toHaveLength(4);
    expect(filterLessons(lessons, "live", "").map((l) => l.title)).toEqual(["Tarmoq hujumlari"]);
    expect(filterLessons(lessons, "scheduled", "").map((l) => l.title)).toEqual([
      "Trivy bilan skanerlash",
    ]);
    expect(filterLessons(lessons, "recordings", "").map((l) => l.title)).toEqual(["RBAC"]);
  });

  it("searches lesson and class names without case, together with the filter", () => {
    expect(filterLessons(lessons, "all", " kubernetes").map((l) => l.title)).toEqual([
      "Trivy bilan skanerlash",
      "RBAC",
    ]);
    expect(filterLessons(lessons, "recordings", "trivy")).toEqual([]);
  });

  it("reads the filter of the address", () => {
    expect(parseLiveFilter("live")).toBe("live");
    expect(parseLiveFilter("zzz")).toBe("all");
    expect(parseLiveFilter(undefined)).toBe("all");
  });

  it("has a tone for every state", () => {
    expect(Object.keys(liveTone).sort()).toEqual(
      ["cancelled", "ended", "live", "recording_ready", "scheduled"].sort(),
    );
  });
});

const teacher = (n: number) =>
  ({ id: `t${n}`, displayName: `Ustoz ${n}`, email: null, status: "active" }) as const;

describe("teacher picker", () => {
  it("keeps the chosen teacher first while a search shows other people", () => {
    const [one, two, three] = [teacher(1), teacher(2), teacher(3)];
    expect(teacherOptions(null, [one, two])).toEqual([one, two]);
    expect(teacherOptions(two, [one, two])).toEqual([one, two]);
    expect(teacherOptions(three, [one])).toEqual([three, one]);
    expect(teacherOptions(three, [])).toEqual([three]);
  });

  it("appends the next page without listing anybody twice", () => {
    const [one, two, three] = [teacher(1), teacher(2), teacher(3)];
    expect(appendTeachers([one, two], [two, three])).toEqual([one, two, three]);
    expect(appendTeachers([], [one])).toEqual([one]);
  });
});

describe("Google's round trip (D-19.51)", () => {
  it("reads the outcome and the refusal's reason", () => {
    expect(parseYoutubeReturn("connected", undefined)).toBe("connected");
    expect(parseYoutubeReturn("denied", "code")).toBe("denied");
    expect(parseYoutubeReturn("expired", undefined)).toBe("expired");
    expect(parseYoutubeReturn("unavailable", undefined)).toBe("unavailable");
    expect(parseYoutubeReturn("failed", undefined)).toBe("failed");
    expect(parseYoutubeReturn("refused", "code")).toBe("refused.code");
    expect(parseYoutubeReturn("refused", "scope")).toBe("refused.scope");
    expect(parseYoutubeReturn("refused", "no-refresh-token")).toBe("refused.noRefreshToken");
    expect(parseYoutubeReturn("refused", "no-channel")).toBe("refused.noChannel");
    expect(parseYoutubeReturn("refused", "api")).toBe("refused.api");
  });

  it("treats an unknown reason as a failure and anything else as no return", () => {
    expect(parseYoutubeReturn("refused", undefined)).toBe("failed");
    expect(parseYoutubeReturn("refused", "toString")).toBe("failed");
    expect(parseYoutubeReturn("refused.code", undefined)).toBeNull();
    expect(parseYoutubeReturn("toString", undefined)).toBeNull();
    expect(parseYoutubeReturn(undefined, undefined)).toBeNull();
  });
});

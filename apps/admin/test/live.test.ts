import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import { filterLessons, liveTone, parseLiveFilter } from "../lib/live";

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

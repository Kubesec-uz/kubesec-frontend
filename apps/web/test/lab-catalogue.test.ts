import { describe, expect, it } from "vitest";
import {
  filterQuery,
  matches,
  narrows,
  NO_FILTERS,
  readFilters,
  type CatalogueLab,
} from "../components/play/catalogue/filters";

const lab = (over: Partial<CatalogueLab> = {}): CatalogueLab => ({
  templateId: "sec-rbac-read-pods",
  title: "Podlarni oʻqish huquqi",
  description: "ServiceAccount uchun Role va RoleBinding yozing.",
  track: "k8s-security",
  difficulty: "easy",
  environment: "kubernetes",
  estimatedMinutes: 15,
  points: 20,
  plan: "free",
  locked: false,
  status: "new",
  sessionId: null,
  tags: ["rbac", "least-privilege"],
  locale: "uz",
  localeFallback: false,
  ...over,
});

describe("lab catalogue filters", () => {
  it("reads known values from the address and drops the rest", () => {
    const params = new URLSearchParams("q=rbac&difficulty=hard&status=in_progress&track=git&x=1");
    expect(readFilters(params, ["git", "k8s-basics"])).toEqual({
      q: "rbac",
      difficulty: "hard",
      status: "in_progress",
      track: "git",
    });
    const unknown = new URLSearchParams("difficulty=extreme&status=done&track=ansible");
    expect(readFilters(unknown, ["git"])).toEqual(NO_FILTERS);
  });

  it("writes the address in a fixed order, without empty filters", () => {
    expect(filterQuery(NO_FILTERS)).toBe("");
    expect(filterQuery({ q: "  pod ", difficulty: null, status: "passed", track: "git" })).toBe(
      "q=pod&status=passed&track=git",
    );
    const round = { q: "oʻqish", difficulty: "medium", status: null, track: null } as const;
    expect(readFilters(new URLSearchParams(filterQuery(round)), [])).toEqual(round);
  });

  it("matches the search in the title, the description and the tags, ignoring case", () => {
    expect(matches(lab(), { ...NO_FILTERS, q: "ROLEBINDING" })).toBe(true);
    expect(matches(lab(), { ...NO_FILTERS, q: "least" })).toBe(true);
    expect(matches(lab(), { ...NO_FILTERS, q: "OʻQISH" })).toBe(true);
    expect(matches(lab(), { ...NO_FILTERS, q: "tofu" })).toBe(false);
  });

  it("matches difficulty and status exactly", () => {
    expect(matches(lab(), { ...NO_FILTERS, difficulty: "easy", status: "new" })).toBe(true);
    expect(matches(lab(), { ...NO_FILTERS, difficulty: "hard" })).toBe(false);
    expect(matches(lab({ status: "passed" }), { ...NO_FILTERS, status: "new" })).toBe(false);
  });

  it("counts a track alone as no narrowing", () => {
    expect(narrows({ ...NO_FILTERS, track: "git" })).toBe(false);
    expect(narrows({ ...NO_FILTERS, q: " " })).toBe(false);
    expect(narrows({ ...NO_FILTERS, status: "passed" })).toBe(true);
  });
});

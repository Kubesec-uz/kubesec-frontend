import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeUz } from "../../../scripts/normalize-uz.mjs";
import { articleCards, featuredArticle, getArticle } from "../lib/mock/articles";
import { courseDetails } from "../lib/mock/course-detail";
import { catalogCourses, homeCards } from "../lib/mock/courses";
import { docGroups, docPages, getDocNeighbours } from "../lib/mock/docs";

const MOCK_DIR = join(__dirname, "../lib/mock");

describe("lib/mock", () => {
  const files = readdirSync(MOCK_DIR).filter((file) => file.endsWith(".ts"));

  it.each(files)("%s stores Uzbek copy with normalised apostrophes", (file) => {
    const src = readFileSync(join(MOCK_DIR, file), "utf8");
    const literals = src.match(/"(?:[^"\\\n]|\\.)*"/g) ?? [];
    for (const lit of literals) expect(normalizeUz(lit)).toBe(lit);
  });

  it("links home cards only to catalog courses", () => {
    const slugs = new Set(catalogCourses.map((course) => course.slug));
    for (const card of Object.values(homeCards).flat()) {
      if (card.slug) expect(slugs).toContain(card.slug);
    }
  });

  it("has a catalog entry for every designed course page", () => {
    const slugs = catalogCourses.map((course) => course.slug);
    for (const course of courseDetails) expect(slugs).toContain(course.slug);
  });

  it("places every designed doc page in the sidebar", () => {
    for (const page of docPages) {
      const group = docGroups.find((g) => g.slug === page.group);
      expect(group?.items.map((item) => item.slug)).toContain(page.slug);
    }
  });

  it("finds previous and next docs in sidebar order", () => {
    const { prev, next } = getDocNeighbours("kubernetes-asoslari", "pod-nima");
    expect(prev?.label).toBe("Konteyner va image");
    expect(next?.label).toBe("Deployment");
    expect(getDocNeighbours("devops", "docker").next).toBeUndefined();
  });

  it("serves the featured article and keeps card slugs unique", () => {
    expect(getArticle(featuredArticle.slug)).toBe(featuredArticle);
    const slugs = [featuredArticle, ...articleCards].map((article) => article.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

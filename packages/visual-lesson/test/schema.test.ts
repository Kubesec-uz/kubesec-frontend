import Ajv from "ajv";
import { describe, expect, it } from "vitest";
import schema from "../schema/visual-lesson.schema.json" with { type: "json" };
import { checkRules, missingTexts, resolveLesson } from "../src/document.ts";
import type { VisualData } from "../src/types.ts";
import { FILES, readLesson, readText } from "./files.ts";

const validate = new Ajv({ allErrors: true }).compile(schema);
const names = Object.keys(FILES) as (keyof typeof FILES)[];
const drafts = names.filter((name) => name !== "network-policy");

/** Every string of the document's Uzbek texts. */
function uzbekTexts(data: VisualData): string[] {
  const found: string[] = [];
  const walk = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(walk);
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if ("uz" in record) return collect(record.uz);
    Object.values(record).forEach(walk);
  };
  const collect = (value: unknown) => {
    if (typeof value === "string") found.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  };
  walk(data);
  return found;
}

describe.each(names)("the lesson file %s", (name) => {
  const { slug, data } = readLesson(name);

  it("has the slug of its file name", () => {
    expect(slug).toBe(name);
  });

  it("is valid against api/visual-lesson.schema.json", () => {
    const valid = validate(data);
    expect(validate.errors ?? []).toEqual([]);
    expect(valid).toBe(true);
  });

  it("keeps the rules the schema cannot state", () => {
    expect(checkRules(data)).toEqual([]);
  });

  it("has every text in Uzbek, Russian and English", () => {
    expect(missingTexts(data, "ru")).toEqual([]);
    expect(missingTexts(data, "en")).toEqual([]);
    for (const language of ["uz", "ru", "en"] as const) {
      const lesson = resolveLesson(slug, data, language);
      expect(lesson.locale).toBe(language);
      expect(lesson.localeFallback).toBe(false);
      for (const step of lesson.steps) expect(step.description.length).toBeGreaterThan(40);
    }
  });

  it("keeps every node of a group inside the group", () => {
    const groups = new Map((data.scene.groups ?? []).map((group) => [group.id, group]));
    for (const node of data.scene.nodes) {
      if (!node.group) continue;
      const group = groups.get(node.group);
      expect(group, node.id).toBeDefined();
      if (!group) continue;
      expect(node.x >= group.x && node.x < group.x + group.w, node.id).toBe(true);
      expect(node.y >= group.y && node.y < group.y + group.h, node.id).toBe(true);
    }
  });

  it("writes Uzbek with ʻ (U+02BB) and ʼ (U+02BC)", () => {
    // oʻ and gʻ never take a typographic quote or a backtick. An ASCII apostrophe only joins
    // an Uzbek suffix to a foreign word ("namespace'da"), so after o or g it is followed by
    // such a suffix ("log'ga") and never by the rest of an Uzbek word ("o'qish", "to'g'ri").
    const suffix =
      /^'(?:ni|ning|ga|da|dan|dagi|lar|i|si|ini|iga|ida|idan|ining|ham|mi|dir)(?![a-z])/;
    const wrong = uzbekTexts(data).filter((text) => {
      if (/[oOgG][‘’`´]/.test(text)) return true;
      for (const match of text.matchAll(/[oOgG](?='[a-z])/g)) {
        if (!suffix.test(text.slice(match.index + 1))) return true;
      }
      return false;
    });
    expect(wrong).toEqual([]);
  });

  it("names its sources with https links and the day they were checked", () => {
    expect(data.sources?.length ?? 0).toBeGreaterThan(0);
    for (const source of data.sources ?? []) expect(source.url).toMatch(/^https:\/\//);
    expect(data.lastChecked).toMatch(/^2026-12-2[34]$/);
  });
});

describe.each(drafts)("the draft %s", (name) => {
  const { data } = readLesson(name);

  it("has five to seven steps, each with a button name", () => {
    expect(data.steps.length).toBeGreaterThanOrEqual(5);
    expect(data.steps.length).toBeLessThanOrEqual(7);
    for (const step of data.steps) expect(step.short?.uz, step.id).toBeTruthy();
  });

  it("was checked on 2026-12-24 against kubernetes.io", () => {
    expect(data.lastChecked).toBe("2026-12-24");
    for (const source of data.sources ?? []) {
      expect(source.url).toMatch(/^https:\/\/kubernetes\.io\/docs\//);
    }
  });

  it("offers a lab of the platform on its last step", () => {
    expect(data.labTemplate).toMatch(
      /^(sec-rbac-read-pods|k8s-service-expose|pss-fix-privileged)$/,
    );
  });

  it("has no statement left to check", () => {
    expect(readText(name)).not.toContain("[TEKSHIRISH]");
  });
});

describe("checkRules", () => {
  const { data } = readLesson("network-policy");
  const copy = (): VisualData => structuredClone(data);

  it("names an unknown link of a step by its pointer", () => {
    const changed = copy();
    changed.steps[1]!.links = { ...changed.steps[1]!.links, "b-a": "ok" };
    expect(checkRules(changed)).toEqual([{ field: "/steps/1/links/b-a", code: "reference" }]);
  });

  it("refuses two nodes in one cell, a node outside the grid and a link to nothing", () => {
    const changed = copy();
    changed.scene.nodes[1]!.x = changed.scene.nodes[0]!.x;
    changed.scene.nodes[1]!.y = changed.scene.nodes[0]!.y;
    changed.scene.nodes[2]!.x = 12;
    changed.scene.links![0]!.to = "nobody";
    expect(checkRules(changed)).toEqual([
      { field: "/scene/nodes/1/x", code: "overlap" },
      { field: "/scene/nodes/2/x", code: "range" },
      { field: "/scene/links/0/to", code: "reference" },
    ]);
  });

  it("wants a description in every language the step has, and a real day", () => {
    const changed = copy();
    delete changed.steps[0]!.description.en;
    changed.lastChecked = "2026-02-30";
    expect(checkRules(changed)).toEqual([
      { field: "/steps/0/description/en", code: "required" },
      { field: "/lastChecked", code: "date" },
    ]);
  });
});

describe("resolveLesson", () => {
  const { slug, data } = readLesson("network-policy");

  it("expands every step to the state of every link and node", () => {
    const lesson = resolveLesson(slug, data, "uz");
    for (const step of lesson.steps) {
      expect(Object.keys(step.links).sort()).toEqual(lesson.scene.links.map((l) => l.id).sort());
      expect(Object.keys(step.nodes).sort()).toEqual(lesson.scene.nodes.map((n) => n.id).sort());
    }
    expect(lesson.steps[2]!.links["fe-be"]).toBe("blocked");
    expect(lesson.steps[0]!.nodes.frontend).toBe("normal");
  });

  it("falls back to Uzbek as a whole when one text lacks the language", () => {
    const changed = structuredClone(data);
    delete changed.steps[3]!.title.ru;
    expect(missingTexts(changed, "ru")).toEqual(["/steps/3/title"]);
    const lesson = resolveLesson(slug, changed, "ru");
    expect(lesson.locale).toBe("uz");
    expect(lesson.localeFallback).toBe(true);
    expect(lesson.title).toBe(data.title.uz);
    // The editor's preview shows the language as far as it is written.
    const preview = resolveLesson(slug, changed, "ru", { lenient: true });
    expect(preview.title).toBe(data.title.ru);
    expect(preview.steps[3]!.title).toBe(data.steps[3]!.title.uz);
  });
});

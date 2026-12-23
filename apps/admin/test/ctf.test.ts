import { describe, expect, it } from "vitest";
import {
  apiTime,
  dynamicValue,
  emptyHint,
  isCtfSlug,
  localTime,
  missingLanguages,
  moved,
  richSource,
  toHintDraft,
  toPageNodes,
} from "../lib/ctf";

describe("challenge texts", () => {
  it("names the languages without a text; Uzbek is never missing", () => {
    expect(missingLanguages(["uz"])).toEqual(["ru", "en"]);
    expect(missingLanguages(["uz", "en"])).toEqual(["ru"]);
    expect(missingLanguages(["uz", "ru", "en"])).toEqual([]);
  });

  it("drops the null marks of a CTF rich text", () => {
    expect(
      toPageNodes([
        { kind: "p", content: ["a", { text: "b", bold: true, italic: null, code: null }] },
        { kind: "ul", items: [[{ text: "c", code: true, href: null }]] },
      ]),
    ).toEqual([
      { kind: "p", content: ["a", { text: "b", bold: true }] },
      { kind: "ul", items: [[{ text: "c", code: true }]] },
    ]);
    expect(richSource(null)).toBe("");
  });

  it("takes slugs as the API does", () => {
    expect(isCtfSlug("web-one-2")).toBe(true);
    expect(isCtfSlug("Web")).toBe(false);
    expect(isCtfSlug("a--b")).toBe(false);
    expect(isCtfSlug("-a")).toBe(false);
  });
});

describe("hints", () => {
  it("sends a hint only when its text and numbers can be sent", () => {
    expect(toHintDraft({ ...emptyHint, body: " x ", cost: "50", unlockAfterMinutes: "" })).toEqual({
      body: "x",
      bodyRu: null,
      bodyEn: null,
      cost: 50,
      unlockAfterMinutes: null,
    });
    expect(toHintDraft({ ...emptyHint, body: "x", id: "h1", unlockAfterMinutes: "30" })).toEqual(
      expect.objectContaining({ id: "h1", cost: 0, unlockAfterMinutes: 30 }),
    );
    expect(toHintDraft({ ...emptyHint, body: "" })).toBeNull();
    expect(toHintDraft({ ...emptyHint, body: "x", cost: "-1" })).toBeNull();
    expect(toHintDraft({ ...emptyHint, body: "x", unlockAfterMinutes: "soon" })).toBeNull();
  });
});

describe("scoring", () => {
  it("falls from the starting points to the lowest over `decay` solves", () => {
    expect(dynamicValue(500, 100, 10, 0)).toBe(500);
    expect(dynamicValue(500, 100, 10, 5)).toBe(400);
    expect(dynamicValue(500, 100, 10, 10)).toBe(100);
    expect(dynamicValue(500, 100, 10, 40)).toBe(100);
    expect(dynamicValue(500, 100, 0, 3)).toBe(500);
  });
});

describe("event times", () => {
  it("reads and writes Tashkent time (UTC+5)", () => {
    expect(apiTime("2026-03-01T10:00")).toBe("2026-03-01T05:00:00.000Z");
    expect(localTime("2026-03-01T05:00:00Z")).toBe("2026-03-01T10:00");
    expect(localTime(null)).toBe("");
    expect(apiTime("")).toBeNull();
    expect(apiTime("2026-02-31T25:00")).toBeNull();
  });

  it("moves a challenge one place", () => {
    expect(moved(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(moved(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
    expect(moved(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
  });
});

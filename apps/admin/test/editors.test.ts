import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import { anchor, articleToText, docToText, textToArticle, textToDoc } from "../lib/blocks";
import { list, number } from "../lib/form";
import { moveLesson, moveModule, type Outline } from "../lib/outline";
import { emptyQuestion, toDraft, withoutOption } from "../lib/question";
import { fromTashkent, toTashkent } from "../lib/time";

describe("article text", () => {
  const blocks: Schemas["ArticleBlock"][] = [
    { type: "h2", text: "Nega RBAC?" },
    { type: "p", text: "Birinchi abzas\nikkinchi qatori bilan." },
    { type: "code", text: "kubectl get pods\n\n## bu sarlavha emas" },
    { type: "p", text: "Oxirgi abzas." },
  ];

  it("comes back as it was written", () => {
    expect(textToArticle(articleToText(blocks))).toEqual(blocks);
  });

  it("reads Windows line ends, extra empty lines and a fence that is not closed", () => {
    expect(textToArticle("Bir\r\n\r\n\r\n\r\nIkki\r\n```yaml\r\na: 1")).toEqual([
      { type: "p", text: "Bir" },
      { type: "p", text: "Ikki" },
      { type: "code", text: "a: 1" },
    ]);
    expect(textToArticle(" \n\n```\n```\n## ")).toEqual([]);
  });

  it("has no callouts: the quote stays text", () => {
    expect(textToArticle("> iqtibos\n> davomi")).toEqual([
      { type: "p", text: "> iqtibos\n> davomi" },
    ]);
  });
});

describe("lesson text", () => {
  const blocks: Schemas["DocBlock"][] = [
    { type: "h2", id: "pod-nima", text: "Pod nima" },
    { type: "h2", id: "kirish", text: "Boshqa nom" },
    {
      type: "p",
      content: [
        "Buyruq: ",
        { code: "kubectl get pods" },
        " — ",
        { text: "batafsil", href: "/docs" },
      ],
    },
    { type: "callout", content: ["Diqqat: ", { code: "root" }, " kerak emas."] },
    { type: "code", text: "apiVersion: v1" },
  ];

  it("comes back as it was written, with the anchors", () => {
    expect(textToDoc(docToText(blocks))).toEqual(blocks);
  });

  it("gives headings their own anchors", () => {
    expect(textToDoc("## Toʻgʻri yoʻl!\n\n## Toʻgʻri yoʻl\n\n## Кириш")).toEqual([
      { type: "h2", id: "togri-yol", text: "Toʻgʻri yoʻl!" },
      { type: "h2", id: "togri-yol-2", text: "Toʻgʻri yoʻl" },
      { type: "h2", id: "bolim", text: "Кириш" },
    ]);
    expect(anchor("  RBAC: rollar ")).toBe("rbac-rollar");
  });

  it("leaves marks that are not complete in the text", () => {
    expect(textToDoc("a ` b [c] (d) [e]()")).toEqual([
      { type: "p", content: ["a ` b [c] (d) [e]()"] },
    ]);
  });
});

describe("outline", () => {
  const outline: Outline = [
    { id: "A", lessons: ["a1", "a2"] },
    { id: "B", lessons: [] },
    { id: "C", lessons: ["c1"] },
  ];
  const lessons = (value: Outline) => value.map((module) => module.lessons.join());

  it("swaps modules and stops at the ends", () => {
    expect(moveModule(outline, "A", 1).map((module) => module.id)).toEqual(["B", "A", "C"]);
    expect(moveModule(outline, "A", -1)).toEqual(outline);
    expect(moveModule(outline, "C", 1)).toEqual(outline);
    expect(moveModule(outline, "unknown", 1)).toEqual(outline);
  });

  it("moves lessons inside a module and over its edge", () => {
    expect(lessons(moveLesson(outline, "a1", 1))).toEqual(["a2,a1", "", "c1"]);
    expect(lessons(moveLesson(outline, "a2", 1))).toEqual(["a1", "a2", "c1"]);
    expect(lessons(moveLesson(outline, "c1", -1))).toEqual(["a1,a2", "c1", ""]);
    expect(moveLesson(outline, "a1", -1)).toEqual(outline);
    expect(moveLesson(outline, "c1", 1)).toEqual(outline);
    expect(moveLesson(outline, "unknown", 1)).toEqual(outline);
  });
});

describe("questions", () => {
  it("keeps the right answer when an option before it goes", () => {
    const question = { ...emptyQuestion, options: ["a", "b", "c"], correct: 2 };
    expect(withoutOption(question, 0)).toMatchObject({ options: ["b", "c"], correct: 1 });
    expect(withoutOption({ ...question, correct: 0 }, 2)).toMatchObject({ correct: 0 });
    expect(withoutOption(question, 2)).toMatchObject({ options: ["a", "b"], correct: null });
  });

  it("sends trimmed texts and no empty hint", () => {
    expect(toDraft({ text: " x ", hint: "  ", options: [" a", "b "], correct: 1 })).toEqual({
      text: "x",
      hint: null,
      options: ["a", "b"],
      correctIndex: 1,
    });
  });
});

describe("fields", () => {
  it("reads numbers and lists", () => {
    const form = new FormData();
    form.set("a", " 5 ");
    form.set("b", "");
    form.set("c", "x");
    expect([number(form, "a"), number(form, "b"), number(form, "c"), number(form, "d")]).toEqual([
      5,
      null,
      null,
      null,
    ]);
    expect(list("a, b,, c ", ",")).toEqual(["a", "b", "c"]);
    expect(list("a, b\n\nc", "\n")).toEqual(["a, b", "c"]);
  });

  it("reads and writes Tashkent times", () => {
    expect(fromTashkent("2026-12-16T02:30")).toBe("2026-12-15T21:30:00.000Z");
    expect(toTashkent("2026-12-15T21:30:00Z")).toBe("2026-12-16T02:30");
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { aboutBlocks, aboutTeam, type AboutTexts } from "../lib/content/about";

const about = (locale: string) =>
  (
    JSON.parse(readFileSync(join(__dirname, "../messages", `${locale}.json`), "utf8")) as {
      about: AboutTexts & { fallback: string };
    }
  ).about;

describe("the About page without the API", () => {
  it.each(["uz", "ru", "en"])("is the catalogue's text as blocks (%s)", (locale) => {
    const t = about(locale);
    const blocks = aboutBlocks(t);
    expect(blocks.map((block) => block.type)).toEqual([
      "hero",
      "cards",
      "heading",
      ...aboutTeam.map(() => "teamMember"),
    ]);
    expect(blocks[0]).toEqual({ type: "hero", eyebrow: t.eyebrow, title: t.title, lead: t.lead });
    expect(blocks[1]).toEqual({ type: "cards", items: t.values });
    expect(blocks[2]).toEqual({ type: "heading", level: 2, text: t.teamTitle });
    expect(blocks[3]).toEqual({ type: "teamMember", name: t.memberName, role: t.memberRole });
  });

  it("has the notice of the Uzbek fallback in every language", () => {
    for (const locale of ["uz", "ru", "en"]) expect(about(locale).fallback).not.toBe("");
  });
});

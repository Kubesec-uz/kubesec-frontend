import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const template = readFileSync(join(__dirname, "../src/email/html/template.ftl"), "utf8");

const tokenFile = (name: string) =>
  readFileSync(join(__dirname, "../../../packages/tokens/src", name), "utf8");
const tokenColours = new Set(
  [tokenFile("design-tokens.json"), tokenFile("extensions.json")].flatMap((json) =>
    (json.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((hex) => hex.toUpperCase()),
  ),
);

describe("e-mail frame", () => {
  it("is white and draws the wordmark as the v2.4 Logo board does on a light background", () => {
    expect(template).toMatch(/<meta name="color-scheme" content="light">/);
    expect(template).toMatch(/<body style="[^"]*background-color:#FFFFFF;/);
    // "KubeSec" dark, ".uz" the light-background green (frontend D-18.2).
    expect(template).toMatch(/color:#07090F;">KubeSec<span style="color:#078A57;">\.uz<\/span>/);
    // The dark-background green belongs to dark surfaces only.
    expect(template).not.toMatch(/#10D47A/i);
  });

  it("passes plain strings to msg(), never text captured as HTML markup", () => {
    // In the HTML e-mails <#assign x>…</#assign> captures markup, and msg("…", x) prints it as
    // "markupOutput(format=HTML, …)" (seen in Mailpit on 2026-12-21).
    const dir = join(__dirname, "../src/email/html");
    for (const name of readdirSync(dir)) {
      expect(readFileSync(join(dir, name), "utf8"), name).not.toMatch(/<#assign\s+\w+\s*>/);
    }
  });

  it("uses only colours of the design tokens", () => {
    const used = (template.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((hex) => hex.toUpperCase());
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((hex) => !tokenColours.has(hex))).toEqual([]);
  });
});

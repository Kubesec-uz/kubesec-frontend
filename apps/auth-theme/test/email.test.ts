import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const template = readFileSync(join(__dirname, "../src/email/html/template.ftl"), "utf8");

describe("e-mail frame", () => {
  it("draws the wordmark as the v2.4 Logo board does on a dark background", () => {
    // The page and the frame around the card are dark...
    expect(template).toMatch(/<body style="[^"]*background-color:#07090F;/);
    // ...so "KubeSec" is light and ".uz" the dark-background green (frontend D-17.1).
    expect(template).toMatch(/color:#F9FAFB;">KubeSec<span style="color:#10D47A;">\.uz<\/span>/);
  });
});

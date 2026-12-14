import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeUz } from "../../../scripts/normalize-uz.mjs";

describe("lib/mock", () => {
  it("stores Uzbek copy with normalised apostrophes", () => {
    const src = readFileSync(join(__dirname, "../lib/mock/showcase.ts"), "utf8");
    const literals = src.match(/"(?:[^"\\\n]|\\.)*"/g) ?? [];
    for (const lit of literals) expect(normalizeUz(lit)).toBe(lit);
  });
});

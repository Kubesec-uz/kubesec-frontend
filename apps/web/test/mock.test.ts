import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeUz } from "../../../scripts/normalize-uz.mjs";

const files = ["lib/mock", "lib/content"].flatMap((dir) =>
  readdirSync(join(__dirname, "..", dir)).map((file) => `${dir}/${file}`),
);

describe("copy in lib/mock and lib/content", () => {
  it.each(files)("%s has normalised Uzbek apostrophes", (file) => {
    const src = readFileSync(join(__dirname, "..", file), "utf8");
    const literals = src.match(/"(?:[^"\\\n]|\\.)*"/g) ?? [];
    for (const lit of literals) expect(normalizeUz(lit)).toBe(lit);
  });
});

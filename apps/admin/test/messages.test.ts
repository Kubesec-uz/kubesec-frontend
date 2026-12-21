import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checkCatalogues, readCatalogues } from "@kubesec/i18n/check";
import { describe, expect, it } from "vitest";
import { normalizeMessages } from "../../../scripts/normalize-uz.mjs";
import { locales } from "../i18n/config";

const read = (locale: string) =>
  JSON.parse(readFileSync(join(__dirname, "../messages", `${locale}.json`), "utf8")) as unknown;

const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : value && typeof value === "object"
      ? Object.values(value).flatMap(strings)
      : [];

describe("messages", () => {
  // The build runs the same check (D-19.2): a missing key, an extra key, a different argument or
  // tag, invalid ICU or a missing plural form in any language fails.
  it("has every Uzbek key in Russian and English, with the same arguments and tags", () => {
    expect(checkCatalogues(readCatalogues(join(__dirname, "../messages")))).toEqual([]);
  });

  it("has a valid file for every locale", () => {
    for (const locale of locales) expect(() => read(locale)).not.toThrow();
  });

  it("uses ʻ (U+02BB) and ʼ (U+02BC) for Uzbek apostrophes", () => {
    const uz = read("uz");
    expect(normalizeMessages(uz)).toEqual(uz);
    for (const s of strings(uz)) expect(s).not.toMatch(/['’‘]/);
  });
});

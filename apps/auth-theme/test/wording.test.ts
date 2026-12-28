import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import englishSet from "keycloakify/login/i18n/messages_defaultSet/en";
import russianSet from "keycloakify/login/i18n/messages_defaultSet/ru";
import { describe, expect, it } from "vitest";
import { LANGUAGES, loginTexts, uzbekDefaultSet, type Language } from "../scripts/texts";
import uzbek from "../src/login/i18n.uz";

const SRC = join(__dirname, "../src");

/** Every file below `dir`, as [path, text]. */
function files(dir: string): [string, string][] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [[path, readFileSync(path, "utf8")]];
  });
}

/** The message keys of the server's login theme (test/server-login-keys.txt). */
const serverKeys = readFileSync(join(__dirname, "server-login-keys.txt"), "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#"));

const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{\d+\}/g)].map(([found]) => found))].sort();

const custom = loginTexts();

/**
 * What a page in each language shows for a key: our text, else the language's default set
 * (Uzbek: i18n.uz.ts; Russian and English: keycloakify's own). keycloakify falls back to its
 * English set after that, so a key missing here shows in English, or as its name.
 */
const shown: Record<Language, Record<string, string>> = {
  uz: { ...Object.fromEntries(uzbekDefaultSet()), ...Object.fromEntries(custom.uz) },
  ru: { ...(russianSet as Record<string, string>), ...Object.fromEntries(custom.ru) },
  en: { ...(englishSet as Record<string, string>), ...Object.fromEntries(custom.en) },
};

/** Every key a page can ask for: the server's and keycloakify's. */
const allKeys = [...new Set([...serverKeys, ...Object.keys(englishSet)])];

describe("wording", () => {
  it("has an Uzbek text for every message of keycloakify's default set", () => {
    const source: Record<string, string> = englishSet;
    expect(Object.keys(uzbek).sort()).toEqual(Object.keys(englishSet).sort());
    // A text is empty only where the original is (the terms of use, which the realm does not show).
    for (const [key, text] of Object.entries(uzbek)) {
      expect(text === "", key).toBe(source[key] === "");
    }
    // The tests and `pnpm i18n:review` read the file as text: they see the same set.
    expect(Object.fromEntries(uzbekDefaultSet())).toEqual(uzbek);
  });

  it("says the same for a wrong password and for an address that has to wait", () => {
    // Another text would tell a stranger that the account exists (D-19.100).
    for (const language of LANGUAGES) {
      const { invalidUserMessage, accountTemporarilyDisabledMessage } = shown[language];
      expect(accountTemporarilyDisabledMessage, language).toBe(invalidUserMessage);
      expect(invalidUserMessage, language).toContain("5");
    }
  });

  it("keeps the placeholders of the original messages in the Uzbek default set", () => {
    const source: Record<string, string> = englishSet;
    for (const [key, text] of Object.entries(uzbek)) {
      expect(placeholders(text), key).toEqual(placeholders(source[key] ?? ""));
    }
  });

  describe.each(LANGUAGES)("in %s", (language) => {
    it("has a text for every message of the server, also those newer than the default sets", () => {
      expect(allKeys.filter((key) => !(key in shown[language]))).toEqual([]);
      expect(serverKeys.filter((key) => !(key in shown[language]))).toEqual([]);
    });

    it("has our own texts (ks*) and only keys the Uzbek has", () => {
      const ours = (texts: Map<string, string>) =>
        [...texts.keys()].filter((key) => key.startsWith("ks")).sort();
      expect(ours(custom[language])).toEqual(ours(custom.uz));
      for (const key of custom[language].keys()) expect(key in shown.uz, key).toBe(true);
    });

    it("keeps the Uzbek text's placeholders in every text we wrote", () => {
      for (const [key, text] of custom[language]) {
        expect(placeholders(text), key).toEqual(placeholders(shown.uz[key] ?? ""));
        expect(text === "", key).toBe(shown.uz[key] === "");
      }
    });

    it("never names the identity server, on any page", () => {
      for (const [key, text] of Object.entries(shown[language])) {
        expect(text, key).not.toMatch(/keycloak/i);
      }
    });
  });

  it("uses ʻ (U+02BB) and ʼ (U+02BC) for Uzbek apostrophes", () => {
    for (const [key, text] of Object.entries(shown.uz)) expect(text, key).not.toMatch(/['’‘]/);
  });

  it("writes Russian and English without Uzbek letters or straight double quotes", () => {
    for (const language of ["ru", "en"] as const) {
      for (const [key, text] of custom[language]) {
        expect(text, `${language} ${key}`).not.toMatch(/[ʻʼ"]/);
      }
    }
  });

  it("follows the glossary in Russian (docs/i18n-glossary.md)", () => {
    for (const [key, text] of Object.entries(shown.ru)) {
      // hisob → аккаунт; email in one spelling; ё where it belongs; «ёлочки».
      expect(text, key).not.toMatch(/уч[её]тн\S* запис/i);
      expect(text, key).not.toMatch(/[eе]-mail|электронн\S* почт/i);
      expect(text, key).not.toMatch(/(^|[^а-яё])еще([^а-яё]|$)/i);
      expect(text, key).not.toMatch(/["']/);
    }
  });

  it("follows the glossary in English (docs/i18n-glossary.md)", () => {
    for (const [key, text] of Object.entries(shown.en)) {
      // Sign in, Sign out, Sign up; email in one spelling; “curly” quotes.
      expect(text, key).not.toMatch(/\blog ?(in|out)\b|\bregister\b/i);
      expect(text, key).not.toMatch(/e-mail/i);
      expect(text, key).not.toMatch(/"/);
    }
  });

  it("never names the identity server in an e-mail", () => {
    // Only the comment lines of theme.properties and the message files are not sent to anyone.
    for (const [path, text] of files(join(SRC, "email"))) {
      const sent = text
        .split("\n")
        .filter((line) => !line.startsWith("#"))
        .join("\n");
      expect(sent, path).not.toMatch(/keycloak/i);
    }
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import english from "keycloakify/login/i18n/messages_defaultSet/en";
import { describe, expect, it } from "vitest";
import uzbek from "../src/login/i18n.uz";

const SRC = join(__dirname, "../src");

/** Every file below `dir`, as [path, text]. */
function files(dir: string): [string, string][] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [[path, readFileSync(path, "utf8")]];
  });
}

/** Keys and texts of `withCustomTranslations` in i18n.ts (a literal the build reads as it is). */
function customTexts(): Map<string, string> {
  const source = readFileSync(join(SRC, "login/i18n.ts"), "utf8");
  const block = source.slice(source.indexOf(".withCustomTranslations("));
  const entries = block.matchAll(/^\s+"?([\w.-]+)"?:\s*\n?\s*"((?:[^"\\]|\\.)*)",?$/gm);
  return new Map([...entries].map(([, key, text]) => [key!, JSON.parse(`"${text}"`) as string]));
}

/** The message keys of the server's login theme (test/server-login-keys.txt). */
const serverKeys = readFileSync(join(__dirname, "server-login-keys.txt"), "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#"));

const placeholders = (text: string) =>
  [...text.matchAll(/\{\d+\}/g)].map(([found]) => found).sort();

describe("wording", () => {
  it("has an Uzbek text for every message of the identity server", () => {
    const source: Record<string, string> = english;
    expect(Object.keys(uzbek).sort()).toEqual(Object.keys(english).sort());
    // A text is empty only where the original is (the terms of use, which the realm does not show).
    for (const [key, text] of Object.entries(uzbek)) {
      expect(text === "", key).toBe(source[key] === "");
    }
  });

  it("has an Uzbek text for every message of the server, also those newer than the default set", () => {
    const custom = customTexts();
    const missing = serverKeys.filter((key) => !(key in uzbek) && !custom.has(key));
    expect(missing).toEqual([]);
    for (const [key, text] of custom) {
      expect(text, key).not.toBe("");
      expect(text, key).not.toMatch(/keycloak/i);
      expect(text, key).not.toMatch(/['’‘]/);
    }
  });

  it("keeps the placeholders of the original messages", () => {
    const source: Record<string, string> = english;
    for (const [key, text] of Object.entries(uzbek)) {
      expect(new Set(placeholders(text)), key).toEqual(new Set(placeholders(source[key] ?? "")));
    }
  });

  it("never names the identity server to the user", () => {
    for (const [key, text] of Object.entries(uzbek)) expect(text, key).not.toMatch(/keycloak/i);
    // E-mails: only the comment line of theme.properties is not sent to anyone.
    for (const [path, text] of files(join(SRC, "email"))) {
      const sent = text
        .split("\n")
        .filter((line) => !line.startsWith("#"))
        .join("\n");
      expect(sent, path).not.toMatch(/keycloak/i);
    }
  });

  it("uses ʻ (U+02BB) and ʼ (U+02BC) for Uzbek apostrophes", () => {
    for (const [key, text] of Object.entries(uzbek)) expect(text, key).not.toMatch(/['’‘]/);
  });
});

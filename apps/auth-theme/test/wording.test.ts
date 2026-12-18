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

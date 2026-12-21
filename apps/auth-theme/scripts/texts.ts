/**
 * The texts this theme writes itself, read from their sources: the tests use them, and so does
 * `pnpm i18n:review` (packages/i18n/src/cli/review.ts). Plain Node, no imports of the theme: the
 * sources are literals (the theme build reads them the same way), so they are parsed, not run.
 *
 * - Sign-in pages: the argument of `withCustomTranslations` in src/login/i18n.ts, per language,
 *   and the Uzbek default set in src/login/i18n.uz.ts. Russian and English pages take
 *   keycloakify's own sets first; our texts replace or complete them.
 * - E-mails: src/email/messages/messages_<language>.properties.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const LANGUAGES = ["uz", "ru", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

const ROOT = fileURLToPath(new URL("..", import.meta.url));

type Literal = { [key: string]: string | Literal };

const SPACE = /(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*/y;
const KEY = /([A-Za-z_$][\w$]*)|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/y;
const STRING = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/y;

/** A JavaScript string literal's content, double- or single-quoted, as its text. */
function unquote(double: string | undefined, single: string | undefined): string {
  if (double !== undefined) return JSON.parse(`"${double}"`) as string;
  return JSON.parse(`"${single!.replace(/\\'/g, "'").replace(/"/g, '\\"')}"`) as string;
}

/** The object literal that starts at `source[from]` ("{"): string values and nested objects. */
function parseObject(source: string, from: number): { value: Literal; end: number } {
  let at = from;
  const match = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const found = pattern.exec(source);
    if (found) at = pattern.lastIndex;
    return found;
  };
  const skip = () => match(SPACE);
  const expectChar = (char: string) => {
    skip();
    if (source[at] !== char) {
      throw new Error(`expected "${char}" at ${at}: ${source.slice(at, at + 40)}`);
    }
    at += 1;
  };

  expectChar("{");
  const value: Literal = {};
  for (;;) {
    skip();
    if (source[at] === "}") return { value, end: at + 1 };
    const key = match(KEY);
    if (!key) throw new Error(`expected a key at ${at}: ${source.slice(at, at + 40)}`);
    const name = key[1] ?? unquote(key[2], key[3]);
    expectChar(":");
    skip();
    if (source[at] === "{") {
      const nested = parseObject(source, at);
      value[name] = nested.value;
      at = nested.end;
    } else {
      const text = match(STRING);
      if (!text) throw new Error(`expected a string for ${name} at ${at}`);
      value[name] = unquote(text[1], text[2]);
    }
    skip();
    if (source[at] === ",") at += 1;
  }
}

function literalAfter(file: string, marker: string): Literal {
  const source = readFileSync(`${ROOT}/${file}`, "utf8");
  const at = source.indexOf(marker);
  if (at < 0) throw new Error(`${file}: no ${marker}`);
  return parseObject(source, source.indexOf("{", at + marker.length)).value;
}

function strings(literal: Literal | string | undefined, where: string): Map<string, string> {
  if (literal === undefined || typeof literal === "string") throw new Error(`${where}: no texts`);
  return new Map(
    Object.entries(literal).map(([key, text]) => {
      if (typeof text !== "string") throw new Error(`${where}.${key}: not a string`);
      return [key, text];
    }),
  );
}

/** Our texts of the sign-in pages, per language (`withCustomTranslations` in i18n.ts). */
export function loginTexts(): Record<Language, Map<string, string>> {
  const all = literalAfter("src/login/i18n.ts", ".withCustomTranslations(");
  const extra = Object.keys(all).filter((key) => !(LANGUAGES as readonly string[]).includes(key));
  if (extra.length > 0) throw new Error(`i18n.ts: unknown languages ${extra.join(", ")}`);
  return {
    uz: strings(all.uz, "uz"),
    ru: strings(all.ru, "ru"),
    en: strings(all.en, "en"),
  };
}

/** The Uzbek default set (i18n.uz.ts): every message of keycloakify's sets, in Uzbek. */
export function uzbekDefaultSet(): Map<string, string> {
  return strings(literalAfter("src/login/i18n.uz.ts", "const messages"), "i18n.uz.ts");
}

/** keycloakify's own Russian or English set (its generated module, parsed like our sources). */
function keycloakifySet(language: "ru" | "en"): Map<string, string> {
  const file = `node_modules/keycloakify/login/i18n/messages_defaultSet/${language}.js`;
  return strings(literalAfter(file, "const messages"), file);
}

/**
 * Every text a sign-in page can show, per language: the base set (our Uzbek default set,
 * keycloakify's Russian and English), then our own texts over it. admin's "Tarjimalar" counts
 * these against the Uzbek keys (frontend D-19.25).
 */
export function pageTexts(): Record<Language, Map<string, string>> {
  const ours = loginTexts();
  const base = { uz: uzbekDefaultSet(), ru: keycloakifySet("ru"), en: keycloakifySet("en") };
  const merged = (language: Language) => new Map([...base[language], ...ours[language]]);
  return { uz: merged("uz"), ru: merged("ru"), en: merged("en") };
}

/** `key=value` lines of a properties file (`\uXXXX` escapes decoded, comments skipped). */
export function readProperties(file: string): Map<string, string> {
  const out = new Map<string, string>();
  const text = readFileSync(file, "utf8").replace(/\\\r?\n\s*/g, "");
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*([#!]|$)/.test(line)) continue;
    const match = /^\s*([^=:\s]+)\s*[=:]\s?(.*)$/.exec(line);
    if (!match) continue;
    const value = match[2]!.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    out.set(match[1]!, value);
  }
  return out;
}

export const emailMessagesFile = (language: Language) =>
  `${ROOT}/src/email/messages/messages_${language}.properties`;

/** The texts of the e-mails in one language. */
export function emailTexts(language: Language): Map<string, string> {
  return readProperties(emailMessagesFile(language));
}

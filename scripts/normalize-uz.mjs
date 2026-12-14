// Normalises Uzbek apostrophes in i18n message files (agreed):
//   oʻ / gʻ  → U+02BB MODIFIER LETTER TURNED COMMA   (ʻ)
//   tutuq belgisi (all other apostrophes) → U+02BC MODIFIER LETTER APOSTROPHE (ʼ)
// Input apostrophes may be ' (U+0027), ’ (U+2019), ‘ (U+2018) or already ʻ/ʼ.
//
// Usage: node scripts/normalize-uz.mjs apps/web/messages/uz.json apps/admin/messages/uz.json
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const TURNED_COMMA = "ʻ"; // ʻ
export const APOSTROPHE = "ʼ"; // ʼ

/**
 * Foreign words that end in "o"/"g" and take a suffix after an apostrophe: there the mark is
 * the tutuq belgisi (Proʼga), not part of the letter oʻ. Extend when new loanwords appear.
 */
export const LOANWORDS = ["Pro", "Falco", "Argo", "Go", "Mongo", "Hugo", "Django"];

const MARKS = /['’‘ʻʼ]/g;

export function normalizeUz(text) {
  return text.replace(MARKS, (_m, offset, whole) => {
    const before = whole.slice(0, offset);
    const word = /([\p{L}\p{N}]+)$/u.exec(before)?.[1] ?? "";
    const prev = before.slice(-1);
    // An apostrophe at a word start or after a non-letter is a quote mark in prose; keep the
    // modifier apostrophe so the files hold only ʻ/ʼ (ASCII quotes never appear in UI copy).
    if (!word) return APOSTROPHE;
    if (LOANWORDS.includes(word)) return APOSTROPHE;
    return /[oOgG]/.test(prev) ? TURNED_COMMA : APOSTROPHE;
  });
}

/** Applies normalizeUz to every string value of a messages object. */
export function normalizeMessages(value) {
  if (typeof value === "string") return normalizeUz(value);
  if (Array.isArray(value)) return value.map(normalizeMessages);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeMessages(v)]));
  }
  return value;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of process.argv.slice(2)) {
    const data = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify(normalizeMessages(data), null, 2) + "\n");
    console.log(`normalized ${file}`);
  }
}

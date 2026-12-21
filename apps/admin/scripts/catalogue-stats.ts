/**
 * `node scripts/catalogue-stats.ts` (before `next build`, `next dev` and the typecheck): counts the
 * keys of every interface catalogue in i18n/catalogue-sources.ts and writes
 * i18n/generated/catalogues.json, which the "Tarjimalar" page imports (D-19.25). The page then
 * needs no catalogue files at run time: the standalone server has only what the build traced.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { flatten, readCatalogues } from "@kubesec/i18n/check";
import { locales, type Locale } from "@kubesec/i18n";
import { CATALOGUE_SOURCES, type CatalogueSource } from "../i18n/catalogue-sources.ts";
import { catalogueStats, type FlatCatalogues } from "../i18n/catalogue-stats.ts";
import { pageTexts } from "../../auth-theme/scripts/texts.ts";

const root = join(import.meta.dirname, "../../..");
const out = join(import.meta.dirname, "../i18n/generated/catalogues.json");

/** `key=value` lines of a Java properties file; `\uXXXX` escapes decoded, continuations joined. */
function readProperties(file: string): Map<string, unknown> {
  const entries = new Map<string, unknown>();
  if (!existsSync(file)) return entries;
  const text = readFileSync(file, "utf8").replace(/\\\r?\n\s*/g, "");
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*([#!]|$)/.test(line)) continue;
    const match = /^\s*([^=:\s]+)\s*[=:]\s?(.*)$/.exec(line);
    if (!match?.[1]) continue;
    const value = (match[2] ?? "").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
    entries.set(match[1], value);
  }
  return entries;
}

function read({ kind, dir }: CatalogueSource): FlatCatalogues {
  const path = join(root, dir);
  const flat = {} as FlatCatalogues;
  if (kind === "json") {
    const catalogues = readCatalogues(path);
    for (const locale of locales) flat[locale] = flatten(catalogues[locale]);
  } else if (kind === "sign-in") {
    const texts = pageTexts();
    for (const locale of locales) flat[locale] = texts[locale];
  } else {
    for (const locale of locales) {
      flat[locale] = readProperties(join(path, `messages_${locale}.properties`));
    }
  }
  return flat;
}

const stats = CATALOGUE_SOURCES.map((source) => catalogueStats(source.id, read(source)));
mkdirSync(join(out, ".."), { recursive: true });
writeFileSync(out, `${JSON.stringify({ catalogues: stats }, null, 2)}\n`);
const line = (counts: Record<Locale, number>) => locales.map((l) => `${l} ${counts[l]}`).join(", ");
for (const { id, total, present } of stats) console.log(`${id}: ${total} keys (${line(present)})`);

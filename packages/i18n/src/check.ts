/**
 * The catalogue check (frontend D-19.2). Each app keeps one ICU catalogue per locale
 * (`messages/uz.json`, `ru.json`, `en.json`); Uzbek is the source. A build or test fails when:
 *
 * - a key of the Uzbek catalogue is missing in another locale, or a locale has a key Uzbek has not;
 * - a text is empty, or not a string where Uzbek has a string (and the other way round);
 * - a text is not valid ICU;
 * - a text's arguments (`{count}`) or rich-text tags (`<b>`) differ from the Uzbek text's: the
 *   names must match; the kind may differ, so Russian can make a plural of Uzbek's plain `{n}`;
 * - a plural lacks a category its language needs: `one`, `few`, `many` and `other` in Russian,
 *   `one` and `other` in English (exact `=N` branches come on top; `other` is always required).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { defaultLocale, locales, type Locale } from "./config.ts";

export type Catalogue = { [key: string]: string | string[] | Catalogue };
export type Catalogues = Record<Locale, Catalogue>;

/** The plural categories (CLDR) each language needs. Uzbek's `one` is never forced: a bare number suffices. */
const PLURAL_CATEGORIES: Record<Locale, string[]> = {
  uz: ["other"],
  ru: ["one", "few", "many", "other"],
  en: ["one", "other"],
};

/** Reads `<dir>/uz.json`, `ru.json` and `en.json`. */
export function readCatalogues(dir: string): Catalogues {
  const read = (locale: Locale) =>
    JSON.parse(readFileSync(join(dir, `${locale}.json`), "utf8")) as Catalogue;
  return { uz: read("uz"), ru: read("ru"), en: read("en") };
}

/**
 * Every leaf as `a.b.c` → text; an array's items as `a.b.0`, `a.b.1` (lists read with `t.raw`,
 * such as a plan's features, so a translation needs as many items). Other leaves keep their
 * value, for the type check.
 */
export function flatten(catalogue: unknown, prefix = ""): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (catalogue === null || typeof catalogue !== "object") return out;
  for (const [key, value] of Object.entries(catalogue)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") {
      for (const [inner, text] of flatten(value, path)) out.set(inner, text);
    } else {
      out.set(path, value);
    }
  }
  return out;
}

type Shape = {
  args: Set<string>;
  tags: Set<string>;
  plurals: { arg: string; options: string[] }[];
};

function shapeOf(elements: MessageFormatElement[], shape: Shape = emptyShape()): Shape {
  for (const element of elements) {
    switch (element.type) {
      case TYPE.argument:
      case TYPE.number:
      case TYPE.date:
      case TYPE.time:
        shape.args.add(element.value);
        break;
      case TYPE.select:
        shape.args.add(element.value);
        for (const option of Object.values(element.options)) shapeOf(option.value, shape);
        break;
      case TYPE.plural:
        shape.args.add(element.value);
        shape.plurals.push({ arg: element.value, options: Object.keys(element.options) });
        for (const option of Object.values(element.options)) shapeOf(option.value, shape);
        break;
      case TYPE.tag:
        shape.tags.add(element.value);
        shapeOf(element.children, shape);
        break;
      default:
        break;
    }
  }
  return shape;
}
const emptyShape = (): Shape => ({ args: new Set(), tags: new Set(), plurals: [] });
const sorted = (set: Set<string>) => [...set].sort().join(", ") || "none";

/** The problems of one app's catalogues; empty when they are complete and consistent. */
export function checkCatalogues(catalogues: Catalogues): string[] {
  const problems: string[] = [];
  const flat = Object.fromEntries(locales.map((l) => [l, flatten(catalogues[l])])) as Record<
    Locale,
    Map<string, unknown>
  >;
  const source = flat[defaultLocale];
  const shapes = new Map<string, Shape>();

  for (const locale of locales) {
    for (const [key, text] of flat[locale]) {
      const where = `${locale}: ${key}`;
      if (locale !== defaultLocale && !source.has(key)) {
        problems.push(`${where}: not in ${defaultLocale}.json`);
        continue;
      }
      if (typeof text !== "string") {
        problems.push(`${where}: not a string`);
        continue;
      }
      if (text.trim() === "") {
        problems.push(`${where}: empty`);
        continue;
      }
      let shape: Shape;
      try {
        shape = shapeOf(parse(text, { requiresOtherClause: true }));
      } catch (error) {
        problems.push(`${where}: not valid ICU (${(error as Error).message})`);
        continue;
      }
      for (const plural of shape.plurals) {
        const missing = PLURAL_CATEGORIES[locale].filter((c) => !plural.options.includes(c));
        if (missing.length > 0) {
          problems.push(`${where}: plural {${plural.arg}} lacks ${missing.join(", ")}`);
        }
      }
      if (locale === defaultLocale) {
        shapes.set(key, shape);
        continue;
      }
      const base = shapes.get(key);
      if (!base) continue;
      if (sorted(base.args) !== sorted(shape.args)) {
        problems.push(
          `${where}: arguments {${sorted(shape.args)}} differ from ${defaultLocale}'s {${sorted(base.args)}}`,
        );
      }
      if (sorted(base.tags) !== sorted(shape.tags)) {
        problems.push(
          `${where}: tags <${sorted(shape.tags)}> differ from ${defaultLocale}'s <${sorted(base.tags)}>`,
        );
      }
    }
    if (locale === defaultLocale) continue;
    for (const key of source.keys()) {
      if (!flat[locale].has(key)) problems.push(`${locale}: ${key}: missing`);
    }
  }
  return problems;
}

/** Number of keys per locale (for the admin's "Tarjimalar" view and the report). */
export function countKeys(catalogues: Catalogues): Record<Locale, number> {
  return Object.fromEntries(
    locales.map((l) => [
      l,
      [...flatten(catalogues[l]).values()].filter((t) => typeof t === "string" && t.trim() !== "")
        .length,
    ]),
  ) as Record<Locale, number>;
}

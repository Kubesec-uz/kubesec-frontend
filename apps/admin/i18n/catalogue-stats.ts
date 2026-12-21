import type { Locale } from "@kubesec/i18n";
import type { CatalogueSource } from "./catalogue-sources.ts";

/** One catalogue's keys (`a.b.c` → text) in each language. */
export type FlatCatalogues = Record<Locale, Map<string, unknown>>;

/** What "Tarjimalar" shows for one catalogue: its Uzbek keys, and how many each language has. */
export type CatalogueStats = {
  id: CatalogueSource["id"];
  /** The keys of the Uzbek source. */
  total: number;
  /** Per language, the source keys with a text that is not empty. */
  present: Record<Locale, number>;
};

const filled = (text: unknown) => typeof text === "string" && text.trim() !== "";

/**
 * Counts against the Uzbek source: a key only Russian has does not count, an empty text does not
 * count (the build's catalogue check, D-19.2, reports both).
 */
export function catalogueStats(id: CatalogueSource["id"], flat: FlatCatalogues): CatalogueStats {
  const keys = [...flat.uz].filter(([, text]) => filled(text)).map(([key]) => key);
  const present = (locale: Locale) => keys.filter((key) => filled(flat[locale].get(key))).length;
  return {
    id,
    total: keys.length,
    present: { uz: keys.length, ru: present("ru"), en: present("en") },
  };
}

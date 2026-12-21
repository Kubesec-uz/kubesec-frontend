/**
 * The platform's languages (step 19, frontend D-19.1). Uzbek in Latin script is the default and
 * the source of meaning; Russian and English are translations of it. There is no Uzbek Cyrillic.
 */
export const locales = ["uz", "ru", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "uz";

/** The cookie that keeps the chosen language (both apps, each on its own host). */
export const LOCALE_COOKIE = "NEXT_LOCALE";
/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Every date and time is shown in Tashkent time, whatever the reader's clock says. */
export const TIME_ZONE = "Asia/Tashkent";

/** The switcher shows each language in its own language. */
export const localeNames: Record<Locale, string> = {
  uz: "Oʻzbekcha",
  ru: "Русский",
  en: "English",
};

/**
 * The tag given to Intl. English is en-GB: day before month, like Uzbek and Russian.
 */
export const intlLocales: Record<Locale, string> = {
  uz: "uz-Latn-UZ",
  ru: "ru-RU",
  en: "en-GB",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * The best of our locales for an Accept-Language header (RFC 9110 §12.5.4): the highest `q`
 * first, then header order; a tag matches by its primary subtag (`ru-RU` → `ru`, `uz-Cyrl` →
 * `uz`, whose only script here is Latin). No header or no match: `uz`.
 */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const weight = q === undefined ? 1 : Number(q.slice(2));
      return { primary: tag.trim().toLowerCase().split("-")[0] ?? "", weight, index };
    })
    .filter(({ weight }) => Number.isFinite(weight) && weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  for (const { primary } of ranked) if (isLocale(primary)) return primary;
  return defaultLocale;
}

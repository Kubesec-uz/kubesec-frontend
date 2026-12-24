/**
 * The language of user content (WCAG 3.1.2): course, lesson and lab texts, names, posts. Phase 1
 * translates only the platform's own words, so an element that shows content says its language
 * with `lang`; screen readers switch to it, and the leftover check of the browser tests skips it.
 */
import { isLocale, type Locale } from "@kubesec/i18n";

export type ContentLang = Locale;

/** Content without a `locale` of its own (names, posts, classes) is written in Uzbek. */
export const CONTENT_LANG: ContentLang = "uz";

/**
 * The language of `item`'s texts: the API's `locale` (the language of the text it sent, step 19
 * phase 2) when there is one, else Uzbek.
 */
export function contentLang(item?: object | null): ContentLang {
  if (item && "locale" in item && isLocale(item.locale)) return item.locale;
  return CONTENT_LANG;
}

/**
 * The language of a text the platform wrote for one person (a notification, in the language of
 * the recipient's profile when it was written): its `locale` when the API sends one, else none,
 * as the page's language is the profile's.
 */
export function ownLang(item: object): ContentLang | undefined {
  return "locale" in item && isLocale(item.locale) ? item.locale : undefined;
}

/**
 * The width of a reading column (a lesson's text, a docs page) that gives 65 to 75 characters a
 * line at 16px (step 21). It goes by the language of the text: Cyrillic letters are wider than
 * Latin ones, so one width cannot give that count to both. Measured in the browser tests.
 */
export function readingMeasure(lang: ContentLang): string {
  return lang === "ru" ? "max-w-[608px]" : "max-w-[544px]";
}

/** The same width for what wraps under the column below 1280px (the lesson's outline). */
export function readingMeasureWrapped(lang: ContentLang): string {
  return lang === "ru" ? "max-[1279px]:max-w-[608px]" : "max-[1279px]:max-w-[544px]";
}

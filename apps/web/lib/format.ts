/**
 * Dates, times, numbers and money for people, in the page's language and in Tashkent time
 * (@kubesec/i18n, D-19.1). Server Components that are async take `formatters(await getLocale())`;
 * the others, and Client Components, `useFormat()`.
 */
import {
  defaultLocale,
  formatDate,
  formatDateTime,
  formatDayMonth,
  formatMoney,
  formatNumber,
  formatRelative,
  formatTime,
  intlLocales,
  isLocale,
  type Locale,
} from "@kubesec/i18n";
import { useLocale } from "next-intl";

type When = string | number | Date;

/** The formatters of one language. */
export function formatters(locale: string) {
  const lang: Locale = isLocale(locale) ? locale : defaultLocale;
  return {
    /** The Intl tag ("uz-Latn-UZ"), for a component that formats by itself (CountUp). */
    intl: intlLocales[lang],
    /** "21.12.2026" (uz, ru), "21/12/2026" (en). */
    date: (value: When) => formatDate(value, lang),
    /** "21.12.2026 09:05". */
    dateTime: (value: When) => formatDateTime(value, lang),
    /** "09:05". */
    time: (value: When) => formatTime(value, lang),
    /** "21-dekabr", "21 декабря", "21 December"; with the year when asked. */
    dayMonth: (value: When, withYear = false) => formatDayMonth(value, lang, withYear),
    /** "5 daqiqa oldin", "5 минут назад", "5 minutes ago". */
    relative: (value: When, now?: When) => formatRelative(value, lang, now),
    /** "12 400" (uz, ru), "12,400" (en). */
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, lang, options),
    /** "70%" (uz, en), "70 %" (ru): `value` is the percentage itself (70, not 0.7). */
    percent: (value: number) =>
      formatNumber(value / 100, lang, { style: "percent", maximumFractionDigits: 1 }),
    /**
     * The API's tiyin as a sum without fractions: "149 000 soʻm", "149 000 сум", "UZS 149,000".
     * Prices are whole soʻm; a stray tiyin rounds.
     */
    money: (tiyin: number) => formatMoney(Math.round(tiyin / 100), lang),
    /** Seconds as hours, with at most one decimal: 5400 → 1.5, shown "1,5" or "1.5". */
    hours: (seconds: number) => Math.round(seconds / 360) / 10,
  };
}

export type Formatters = ReturnType<typeof formatters>;

/** The formatters of the page's language, for Client and synchronous Server Components. */
export function useFormat(): Formatters {
  return formatters(useLocale());
}

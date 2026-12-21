import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  intlLocales,
  TIME_ZONE,
  type Locale,
} from "@kubesec/i18n";

type When = string | number | Date;

/**
 * The page's formatters (D-19.22): dates, numbers and sums in the admin's language and in
 * Tashkent time. `formatsFor(await getLocale())` on the server, `formatsFor(useLocale())` in the
 * browser.
 */
export function formatsFor(locale: Locale) {
  return {
    /** "21.12.2026"; "21/12/2026" in English. */
    date: (value: When) => formatDate(value, locale),
    /** "21.12.2026 09:05". */
    dateTime: (value: When) => formatDateTime(value, locale),
    /** "1 234"; "1,234" in English. */
    number: (value: number) => formatNumber(value, locale),
    /** A share (0.85) as "85%", "85 %" in Russian. */
    percent: (share: number) =>
      formatNumber(share, locale, { style: "percent", maximumFractionDigits: 0 }),
    /** The API counts sums in tiyin; they are shown in whole soʻm: "149 000 soʻm". */
    money: (tiyin: number) => formatMoney(tiyin / 100, locale),
    /**
     * A month as the API writes it ("2026-12") for people: "dekabr, 2026", "декабрь 2026 г.",
     * "December 2026". @kubesec/i18n has no month format; this one follows its rules (Intl, the
     * language's tag, Tashkent time).
     */
    month: (yearMonth: string) =>
      new Intl.DateTimeFormat(intlLocales[locale], {
        month: "long",
        year: "numeric",
        timeZone: TIME_ZONE,
      }).format(new Date(`${yearMonth}-01T12:00:00+05:00`)),
  };
}

export type Formats = ReturnType<typeof formatsFor>;

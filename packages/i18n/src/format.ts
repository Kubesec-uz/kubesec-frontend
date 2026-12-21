/**
 * Dates, times, numbers and money for people, in their language and in Tashkent time. Messages
 * never contain these values written out: they take them as arguments, formatted here.
 */
import { intlLocales, TIME_ZONE, type Locale } from "./config.ts";

type When = string | number | Date;
const toDate = (value: When) => (value instanceof Date ? value : new Date(value));

const cache = new Map<string, Intl.DateTimeFormat>();
function dateTimeFormat(locale: Locale, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}:${JSON.stringify(options)}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(intlLocales[locale], { timeZone: TIME_ZONE, ...options });
    cache.set(key, format);
  }
  return format;
}

/**
 * "21.12.2026" (uz, ru), "21/12/2026" (en). Intl writes Uzbek with slashes; the design and
 * common Uzbek use dots, as Russian does.
 */
export function formatDate(value: When, locale: Locale): string {
  const format = dateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
  if (locale !== "uz") return format.format(toDate(value));
  const parts = Object.fromEntries(
    format.formatToParts(toDate(value)).map(({ type, value: part }) => [type, part]),
  );
  return `${parts.day}.${parts.month}.${parts.year}`;
}

/** "21-dekabr" (uz), "21 декабря" (ru), "21 December" (en); with the year when `withYear`. */
export function formatDayMonth(value: When, locale: Locale, withYear = false): string {
  return dateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(toDate(value));
}

/** "09:05" in every language (24-hour clock). */
export function formatTime(value: When, locale: Locale): string {
  return dateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    toDate(value),
  );
}

/** The date and the time: "21.12.2026 09:05". */
export function formatDateTime(value: When, locale: Locale): string {
  return `${formatDate(value, locale)} ${formatTime(value, locale)}`;
}

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.34524],
  ["month", 12],
  ["year", Number.POSITIVE_INFINITY],
];

/** "5 daqiqa oldin", "5 минут назад", "5 minutes ago"; "kecha", "вчера", "yesterday". */
export function formatRelative(value: When, locale: Locale, now: When = Date.now()): string {
  let amount = (toDate(value).getTime() - toDate(now).getTime()) / 1000;
  const format = new Intl.RelativeTimeFormat(intlLocales[locale], { numeric: "auto" });
  for (const [unit, size] of RELATIVE_STEPS) {
    if (Math.abs(amount) < size) return format.format(Math.round(amount), unit);
    amount /= size;
  }
  return format.format(Math.round(amount), "year");
}

/** "1 234 567,5" (uz, ru), "1,234,567.5" (en). */
export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(intlLocales[locale], options).format(value);
}

/**
 * Sums in soʻm, without fractions: "149 000 soʻm" (uz), "149 000 сум" (ru), "UZS 149,000" (en).
 * Intl writes "UZS" in Russian; the glossary's word is «сум».
 */
export function formatMoney(amount: number, locale: Locale): string {
  if (locale === "ru") return `${formatNumber(amount, locale, { maximumFractionDigits: 0 })} сум`;
  return new Intl.NumberFormat(intlLocales[locale], {
    style: "currency",
    currency: "UZS",
    maximumFractionDigits: 0,
  }).format(amount);
}

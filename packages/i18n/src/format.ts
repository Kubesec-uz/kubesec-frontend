/**
 * Dates, times, numbers and money for people, in their language and in Tashkent time. Messages
 * never contain these values written out: they take them as arguments, formatted here.
 *
 * Uzbek is written from fixed rules, not from the runtime's Uzbek data. Browsers may ship
 * none: Chromium 160 says it supports `uz-Latn-UZ` and still writes "1,234,567.5",
 * "2026 M12 21" and "yesterday", while Node writes "1 234 567,5", "21-dekabr, 2026" and "kecha".
 * The two differ, so a client component broke hydration. The rules are the output of Node's ICU
 * (CLDR), with one change: ʻ (U+02BB), as the glossary writes Uzbek, where CLDR has ‘ (U+2018).
 * Uzbek numbers are Russian's (a no-break space between groups, a decimal comma), and every
 * browser has Russian.
 */
import { intlLocales, TIME_ZONE, type Locale } from "./config.ts";

/** The Intl tag for numbers: Uzbek borrows Russian's, which are the same (see above). */
const numberTag = (locale: Locale) => (locale === "uz" ? intlLocales.ru : intlLocales[locale]);

/** Uzbek month names (CLDR's format names), January first. */
const UZ_MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
] as const;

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

/** Day, month (1–12) and year in Tashkent, as numbers. */
function tashkentDay(value: When): { day: number; month: number; year: number } {
  const parts = dateTimeFormat("en", { day: "numeric", month: "numeric", year: "numeric" })
    .formatToParts(toDate(value))
    .filter(({ type }) => type === "day" || type === "month" || type === "year")
    .map(({ type, value: part }) => [type, Number(part)] as const);
  const { day = 1, month = 1, year = 1970 } = Object.fromEntries(parts);
  return { day, month, year };
}

const twoDigits = (n: number) => String(n).padStart(2, "0");

/**
 * "21.12.2026" (uz, ru), "21/12/2026" (en). Intl writes Uzbek with slashes; the design and
 * common Uzbek use dots, as Russian does.
 */
export function formatDate(value: When, locale: Locale): string {
  if (locale === "uz") {
    const { day, month, year } = tashkentDay(value);
    return `${twoDigits(day)}.${twoDigits(month)}.${year}`;
  }
  return dateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(
    toDate(value),
  );
}

/** "21-dekabr" (uz), "21 декабря" (ru), "21 December" (en); with the year when `withYear`. */
export function formatDayMonth(value: When, locale: Locale, withYear = false): string {
  if (locale === "uz") {
    const { day, month, year } = tashkentDay(value);
    return `${day}-${UZ_MONTHS[month - 1]}${withYear ? `, ${year}` : ""}`;
  }
  return dateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(toDate(value));
}

/** "dekabr, 2026" (uz), "декабрь 2026 г." (ru), "December 2026" (en). */
export function formatMonthYear(value: When, locale: Locale): string {
  if (locale === "uz") {
    const { month, year } = tashkentDay(value);
    return `${UZ_MONTHS[month - 1]}, ${year}`;
  }
  return dateTimeFormat(locale, { month: "long", year: "numeric" }).format(toDate(value));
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

type RelativeUnit = "second" | "minute" | "hour" | "day" | "week" | "month" | "year";

const RELATIVE_STEPS: [RelativeUnit, number][] = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.34524],
  ["month", 12],
  ["year", Number.POSITIVE_INFINITY],
];

/** Uzbek relative times (CLDR, `numeric: "auto"`): the unit, and the words for −1, 0 and +1. */
const UZ_RELATIVE: Record<RelativeUnit, { unit: string; near?: [string, string, string] }> = {
  second: { unit: "soniya", near: ["1 soniya oldin", "hozir", "1 soniyadan keyin"] },
  minute: { unit: "daqiqa", near: ["1 daqiqa oldin", "shu daqiqada", "1 daqiqadan keyin"] },
  hour: { unit: "soat", near: ["1 soat oldin", "shu soatda", "1 soatdan keyin"] },
  day: { unit: "kun", near: ["kecha", "bugun", "ertaga"] },
  week: { unit: "hafta", near: ["oʻtgan hafta", "shu hafta", "keyingi hafta"] },
  month: { unit: "oy", near: ["oʻtgan oy", "shu oy", "keyingi oy"] },
  year: { unit: "yil", near: ["oʻtgan yil", "shu yil", "keyingi yil"] },
};

function relative(amount: number, unit: RelativeUnit, locale: Locale): string {
  if (locale !== "uz") {
    return new Intl.RelativeTimeFormat(intlLocales[locale], { numeric: "auto" }).format(
      amount,
      unit,
    );
  }
  const { unit: word, near } = UZ_RELATIVE[unit];
  if (near && Math.abs(amount) <= 1) return near[amount + 1]!;
  const count = formatNumber(Math.abs(amount), "uz");
  return amount < 0 ? `${count} ${word} oldin` : `${count} ${word}dan keyin`;
}

/** "5 daqiqa oldin", "5 минут назад", "5 minutes ago"; "kecha", "вчера", "yesterday". */
export function formatRelative(value: When, locale: Locale, now: When = Date.now()): string {
  let amount = (toDate(value).getTime() - toDate(now).getTime()) / 1000;
  for (const [unit, size] of RELATIVE_STEPS) {
    // `+ 0` turns −0 into 0.
    if (Math.abs(amount) < size) return relative(Math.round(amount) + 0, unit, locale);
    amount /= size;
  }
  return relative(Math.round(amount) + 0, "year", locale);
}

/**
 * "1 234 567,5" (uz, ru), "1,234,567.5" (en). A percentage is "42%" in Uzbek (CLDR), "42 %" in
 * Russian.
 */
export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions) {
  const text = new Intl.NumberFormat(numberTag(locale), options).format(value);
  return locale === "uz" && options?.style === "percent" ? text.replace(/\s%$/u, "%") : text;
}

/**
 * Sums in soʻm, without fractions: "149 000 soʻm" (uz), "149 000 сум" (ru), "UZS 149,000" (en).
 * Intl writes "UZS" in Russian; the glossary's word is «сум».
 */
export function formatMoney(amount: number, locale: Locale): string {
  const whole = () => formatNumber(amount, locale, { maximumFractionDigits: 0 });
  if (locale === "ru") return `${whole()} сум`;
  if (locale === "uz") return `${whole()}\u00a0soʻm`;
  return new Intl.NumberFormat(intlLocales[locale], {
    style: "currency",
    currency: "UZS",
    maximumFractionDigits: 0,
  }).format(amount);
}

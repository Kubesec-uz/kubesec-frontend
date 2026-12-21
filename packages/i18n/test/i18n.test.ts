import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";
import { checkCatalogues, type Catalogues } from "../src/check.ts";
import { negotiateLocale } from "../src/config.ts";
import {
  formatDate,
  formatDayMonth,
  formatMoney,
  formatMonthYear,
  formatNumber,
  formatRelative,
  formatTime,
} from "../src/format.ts";
import { findUzbekLeftovers } from "../src/leftovers.ts";

describe("negotiateLocale", () => {
  it("takes the best of uz, ru and en by q, then by order", () => {
    expect(negotiateLocale("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(negotiateLocale("de-DE,en;q=0.5,ru;q=0.4")).toBe("en");
    expect(negotiateLocale("en;q=0.2, ru;q=0.7")).toBe("ru");
    expect(negotiateLocale("uz-Cyrl-UZ")).toBe("uz");
  });
  it("falls back to uz", () => {
    expect(negotiateLocale(undefined)).toBe("uz");
    expect(negotiateLocale("")).toBe("uz");
    expect(negotiateLocale("de, fr;q=0.8")).toBe("uz");
    expect(negotiateLocale("ru;q=0")).toBe("uz");
  });
});

describe("formats (Tashkent time)", () => {
  const at = "2026-12-21T04:05:00Z"; // 09:05 in Tashkent
  it("writes dates the design's way in Uzbek and the language's way otherwise", () => {
    expect(formatDate(at, "uz")).toBe("21.12.2026");
    expect(formatDate(at, "ru")).toBe("21.12.2026");
    expect(formatDate(at, "en")).toBe("21/12/2026");
    expect(formatTime(at, "en")).toBe("09:05");
  });
  it("writes relative times and money per language", () => {
    const now = "2026-12-21T04:10:00Z";
    expect(formatRelative(at, "uz", now)).toBe("5 daqiqa oldin");
    expect(formatRelative(at, "ru", now)).toBe("5 минут назад");
    expect(formatRelative(at, "en", now)).toBe("5 minutes ago");
    expect(formatMoney(149000, "uz").replace(/\s/g, " ")).toBe("149 000 soʻm");
    expect(formatMoney(149000, "ru").replace(/\s/g, " ")).toBe("149 000 сум");
    expect(formatMoney(149000, "en").replace(/\s/g, " ")).toBe("UZS 149,000");
  });
});

describe("findUzbekLeftovers", () => {
  it("finds oʻ/gʻ words in any spelling and frequent Uzbek words", () => {
    expect(findUzbekLeftovers("Начать урок — Darsni boshlash")).toContain("boshlash");
    expect(findUzbekLeftovers("Kurslar roʻyxati")).toEqual(
      expect.arrayContaining(["Kurslar", "roʻyxati"]),
    );
    expect(findUzbekLeftovers("o'rganish")).toEqual(["o'rganish"]);
  });
  it("leaves English and Russian alone", () => {
    expect(findUzbekLeftovers("Don't stop: the log's last line. It's the dog's bowl.")).toEqual([]);
    expect(findUzbekLeftovers("Начать лабораторную, kubectl get pods")).toEqual([]);
  });
});

const catalogues = (ru: Record<string, string>, en: Record<string, string>): Catalogues => ({
  uz: { a: { n: "{n} ta dars", hi: "Salom, <b>{name}</b>!" } },
  ru: { a: ru },
  en: { a: en },
});
const RU_LESSONS = "{n, plural, one {# урок} few {# урока} many {# уроков} other {# урока}}";
const EN_LESSONS = "{n, plural, one {# lesson} other {# lessons}}";

describe("checkCatalogues", () => {
  it("accepts complete catalogues, with plurals where Uzbek has a plain number", () => {
    expect(
      checkCatalogues(
        catalogues(
          { n: RU_LESSONS, hi: "Привет, <b>{name}</b>!" },
          { n: EN_LESSONS, hi: "Hello, <b>{name}</b>!" },
        ),
      ),
    ).toEqual([]);
  });
  it("reports a missing key, an empty text and a key Uzbek lacks", () => {
    const problems = checkCatalogues(
      catalogues({ n: RU_LESSONS, hi: "", extra: "x" }, { n: EN_LESSONS }),
    );
    expect(problems).toEqual(
      expect.arrayContaining([
        "ru: a.hi: empty",
        "ru: a.extra: not in uz.json",
        "en: a.hi: missing",
      ]),
    );
  });
  it("reports an argument or a tag that differs from Uzbek", () => {
    const problems = checkCatalogues(
      catalogues(
        { n: RU_LESSONS, hi: "Привет, <b>{user}</b>!" },
        { n: EN_LESSONS, hi: "Hello, {name}!" },
      ),
    );
    expect(problems).toEqual([
      "ru: a.hi: arguments {user} differ from uz's {name}",
      "en: a.hi: tags <none> differ from uz's <b>",
    ]);
  });
  it("requires the plural categories of each language", () => {
    const problems = checkCatalogues(
      catalogues(
        { n: "{n, plural, one {# урок} other {# уроков}}", hi: "Привет, <b>{name}</b>!" },
        { n: "{n, plural, other {# lessons}}", hi: "Hello, <b>{name}</b>!" },
      ),
    );
    expect(problems).toEqual([
      "ru: a.n: plural {n} lacks few, many",
      "en: a.n: plural {n} lacks one",
    ]);
  });
  it("Russian plurals pick the right form for 1, 2, 5 and 21", () => {
    const format = new IntlMessageFormat(RU_LESSONS, "ru");
    expect([1, 2, 5, 21].map((n) => format.format({ n }))).toEqual([
      "1 урок",
      "2 урока",
      "5 уроков",
      "21 урок",
    ]);
  });
});

// Uzbek is written from fixed rules (format.ts): they must give what Node's full ICU gives, with
// ʻ for CLDR's ‘. If ICU's Uzbek changes, this test says so.
describe("Uzbek without the runtime's Uzbek data", () => {
  const cldr = (text: string) => text.replace(/\u2018/g, "ʻ");
  const tag = "uz-Latn-UZ";
  const zone = { timeZone: "Asia/Tashkent" };
  const days = [0, 40, 100, 160, 200, 250, 300, 340].map(
    (d) => Date.UTC(2026, 0, 1, 20) + d * 864e5,
  );

  it("writes numbers, percentages and sums as ICU's Uzbek does", () => {
    for (const n of [0, 7, 1234, 1234567.5, -98765.25]) {
      expect(formatNumber(n, "uz")).toBe(new Intl.NumberFormat(tag).format(n));
    }
    const percent = { style: "percent", maximumFractionDigits: 0 } as const;
    expect(formatNumber(0.42, "uz", percent)).toBe(
      new Intl.NumberFormat(tag, percent).format(0.42),
    );
    const money = { style: "currency", currency: "UZS", maximumFractionDigits: 0 } as const;
    expect(formatMoney(149000, "uz")).toBe(new Intl.NumberFormat(tag, money).format(149000));
  });

  it("writes days and months as ICU's Uzbek does, in Tashkent", () => {
    for (const at of days) {
      const long = new Intl.DateTimeFormat(tag, { ...zone, day: "numeric", month: "long" });
      const withYear = new Intl.DateTimeFormat(tag, {
        ...zone,
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const monthYear = new Intl.DateTimeFormat(tag, { ...zone, month: "long", year: "numeric" });
      expect(formatDayMonth(at, "uz")).toBe(long.format(at));
      expect(formatDayMonth(at, "uz", true)).toBe(withYear.format(at));
      expect(formatMonthYear(at, "uz")).toBe(monthYear.format(at));
    }
    // 31 December 20:00 UTC is already 1 January in Tashkent.
    expect(formatDate(Date.UTC(2026, 11, 31, 20), "uz")).toBe("01.01.2027");
  });

  it("writes relative times as ICU's Uzbek does", () => {
    const rtf = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
    const now = Date.UTC(2026, 11, 21, 12);
    const cases: [number, Intl.RelativeTimeFormatUnit, number][] = [
      [0, "second", 0],
      [-30, "second", -30],
      [90, "minute", 2],
      [-60, "minute", -1],
      [-5 * 60, "minute", -5],
      [-3600, "hour", -1],
      [3 * 3600, "hour", 3],
      [-86400, "day", -1],
      [86400, "day", 1],
      [-3 * 86400, "day", -3],
      [-7 * 86400, "week", -1],
      [14 * 86400, "week", 2],
      [-40 * 86400, "month", -1],
      [-400 * 86400, "year", -1],
      [-800 * 86400, "year", -2],
    ];
    for (const [seconds, unit, amount] of cases) {
      const at = now + seconds * 1000;
      expect(formatRelative(at, "uz", now), `${seconds} s`).toBe(cldr(rtf.format(amount, unit)));
    }
  });
});

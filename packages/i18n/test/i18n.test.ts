import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";
import { checkCatalogues, type Catalogues } from "../src/check.ts";
import { negotiateLocale } from "../src/config.ts";
import { formatDate, formatMoney, formatRelative, formatTime } from "../src/format.ts";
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

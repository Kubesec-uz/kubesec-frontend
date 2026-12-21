import { describe, expect, it } from "vitest";
import { contentLang } from "../components/content";
import { chooseLocale } from "../i18n/config";
import { formatsFor } from "../lib/format";

/** Intl's spaces (no-break, narrow no-break) as plain ones, to compare. */
const plain = (text: string) => text.replace(/\s/g, " ");

describe("the admin's language (D-19.20)", () => {
  it("takes the profile, then the cookie, then Accept-Language, then uz", () => {
    expect(chooseLocale({ profile: "en", cookie: "ru", acceptLanguage: "uz" })).toBe("en");
    expect(chooseLocale({ profile: null, cookie: "ru", acceptLanguage: "en" })).toBe("ru");
    expect(chooseLocale({ cookie: "xx", acceptLanguage: "ru-RU,en;q=0.5" })).toBe("ru");
    expect(chooseLocale({ acceptLanguage: "de-DE,en-US;q=0.8" })).toBe("en");
    expect(chooseLocale({ acceptLanguage: "de-DE" })).toBe("uz");
    expect(chooseLocale({})).toBe("uz");
  });
});

describe("content in its own language (D-19.23)", () => {
  it("is the item's locale when the API sends one, else Uzbek", () => {
    expect(contentLang({ title: "Kubernetes asoslari", locale: "ru" })).toBe("ru");
    expect(contentLang({ title: "Kubernetes asoslari", locale: "de" })).toBe("uz");
    expect(contentLang({ title: "Kubernetes asoslari" })).toBe("uz");
    expect(contentLang(null)).toBe("uz");
  });
});

describe("formats (D-19.22)", () => {
  it("writes sums from tiyin in each language", () => {
    expect(plain(formatsFor("uz").money(149_000_00))).toBe("149 000 soʻm");
    expect(plain(formatsFor("ru").money(149_000_00))).toBe("149 000 сум");
    expect(plain(formatsFor("en").money(149_000_00))).toBe("UZS 149,000");
  });

  it("writes dates, numbers, shares and months", () => {
    const at = "2026-12-21T04:05:00Z";
    expect(formatsFor("uz").dateTime(at)).toBe("21.12.2026 09:05");
    expect(formatsFor("en").date(at)).toBe("21/12/2026");
    expect(plain(formatsFor("ru").number(1234567))).toBe("1 234 567");
    expect(plain(formatsFor("ru").percent(0.85))).toBe("85 %");
    expect(formatsFor("en").percent(1)).toBe("100%");
    expect(formatsFor("uz").month("2026-12")).toBe("dekabr, 2026");
    expect(formatsFor("en").month("2026-01")).toBe("January 2026");
  });
});

import { describe, expect, it } from "vitest";
// The site's languages (frontend D-19.1), read from the source: the theme is a separate bundle.
import { localeNames, locales } from "../../../packages/i18n/src/config";
import { LANGUAGES, languageLinks } from "../src/login/components/Layout";

/** As the server lists the realm's languages: sorted by name, so English first. */
const offered = [
  { languageTag: "en", href: "/auth?kc_locale=en" },
  { languageTag: "uz", href: "/auth?kc_locale=uz" },
  { languageTag: "ru", href: "/auth?kc_locale=ru" },
];

describe("the language switcher", () => {
  it("names the site's languages in the site's order, each in its own language", () => {
    expect(LANGUAGES.map(({ tag }) => tag)).toEqual([...locales]);
    for (const { tag, name } of LANGUAGES) expect(name).toBe(localeNames[tag]);
  });

  it("shows Oʻzbekcha, Русский, English whatever order the server sends", () => {
    expect(languageLinks(offered, "ru")).toEqual([
      { tag: "uz", name: "Oʻzbekcha", href: "/auth?kc_locale=uz", current: false },
      { tag: "ru", name: "Русский", href: "/auth?kc_locale=ru", current: true },
      { tag: "en", name: "English", href: "/auth?kc_locale=en", current: false },
    ]);
  });

  it("leaves out a language the realm does not offer", () => {
    expect(languageLinks(offered.slice(1), "uz").map(({ tag }) => tag)).toEqual(["uz", "ru"]);
  });
});

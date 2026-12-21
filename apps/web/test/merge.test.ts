import { describe, expect, it } from "vitest";
import { mergeMessages } from "../i18n/merge";

describe("mergeMessages", () => {
  it("falls back to the base locale for missing and empty keys", () => {
    const uz = {
      nav: { login: "Kirish", register: "Roʻyxatdan oʻtish" },
      common: { home: "Bosh sahifa" },
    };
    const ru = { nav: { login: "Войти", register: "" } };
    expect(mergeMessages(uz, ru)).toEqual({
      nav: { login: "Войти", register: "Roʻyxatdan oʻtish" },
      common: { home: "Bosh sahifa" },
    });
  });

  it("returns the base unchanged for an empty locale", () => {
    const uz = { a: "x" };
    expect(mergeMessages(uz, {})).toEqual(uz);
  });

  it("keeps lists as lists, taking the translation's whole", () => {
    const uz = { plan: { features: ["Kurslar", "Lablar"], name: "Bepul" } };
    const ru = { plan: { features: ["Курсы", "Лабораторные"] } };
    const merged = mergeMessages(uz, ru);
    expect(merged).toEqual({ plan: { features: ["Курсы", "Лабораторные"], name: "Bepul" } });
    expect(Array.isArray((merged.plan as { features: unknown }).features)).toBe(true);
  });
});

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
});

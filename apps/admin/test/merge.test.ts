import { describe, expect, it } from "vitest";
import { mergeMessages } from "../i18n/merge";

describe("mergeMessages", () => {
  it("falls back to Uzbek for empty texts and keeps lists as lists", () => {
    const uz = { nav: { users: "Foydalanuvchilar", list: ["Bir", "Ikki"] } };
    const en = { nav: { users: "", list: ["One", "Two"] } };
    expect(mergeMessages(uz, en)).toEqual({
      nav: { users: "Foydalanuvchilar", list: ["One", "Two"] },
    });
  });
});

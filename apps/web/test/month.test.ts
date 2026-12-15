import { describe, expect, it } from "vitest";
import { formatMonth, monthRange, parseMonth } from "../lib/month";

describe("month", () => {
  const now = new Date("2026-12-31T20:00:00Z"); // already January in Tashkent

  it("reads the month of the URL, else the current one in Tashkent", () => {
    expect(parseMonth("2026-02", now)).toEqual({ year: 2026, month: 2 });
    for (const bad of [undefined, "", "2026-13", "2026-2", "x2026-02"])
      expect(parseMonth(bad, now)).toEqual({ year: 2027, month: 1 });
    expect(formatMonth({ year: 2026, month: 2 })).toBe("2026-02");
  });

  it("spans the whole month", () => {
    expect(monthRange({ year: 2026, month: 2 })).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(monthRange({ year: 2028, month: 2 }).to).toBe("2028-02-29");
    expect(monthRange({ year: 2026, month: 12 }).to).toBe("2026-12-31");
  });
});

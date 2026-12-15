import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatDate,
  formatDateTime,
  formatHours,
  formatNumber,
  formatSum,
  isoDay,
} from "../src/format";

describe("format", () => {
  it("shows dates in Tashkent time", () => {
    expect(formatDate("2026-12-15T20:30:00Z")).toBe("16.12.2026");
    expect(formatDateTime("2026-12-15T20:30:00Z")).toBe("16.12.2026 01:30");
    expect(isoDay("2026-12-15T20:30:00Z")).toBe("2026-12-16");
  });

  it("groups numbers and writes tiyin as soʻm", () => {
    expect(formatNumber(1234567)).toBe("1 234 567");
    expect(formatNumber(-1000)).toBe("−1 000");
    expect(formatSum(14_900_000)).toBe("149 000 soʻm");
    expect(formatSum(105)).toBe("1,05 soʻm");
    expect(formatSum(0)).toBe("0 soʻm");
  });

  it("writes durations", () => {
    expect(formatClock(401)).toBe("06:41");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(-1)).toBe("00:00");
    expect(formatHours(5400)).toBe("1,5");
    expect(formatHours(7200)).toBe("2");
  });
});

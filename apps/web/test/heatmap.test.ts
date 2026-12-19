import { describe, expect, it } from "vitest";
import { buildHeatGrid, heatRange, HEAT_DAYS, streakOf } from "../lib/heatmap";

describe("heatmap range", () => {
  it("asks for the last 91 days up to today in Tashkent", () => {
    expect(heatRange(new Date("2026-12-16T10:00:00Z"))).toEqual({
      from: "2026-09-17",
      to: "2026-12-16",
    });
    // 20:00 UTC is already the next day in Tashkent.
    expect(heatRange(new Date("2026-12-31T20:00:00Z")).to).toBe("2027-01-01");
    expect(HEAT_DAYS).toBe(91);
  });
});

describe("heatmap grid", () => {
  // 2026-12-16 is a Wednesday.
  const grid = buildHeatGrid(
    [
      { date: "2026-12-16", count: 5, level: 3 },
      { date: "2026-12-14", count: 1, level: 9 },
      { date: "2026-12-15", count: 0, level: -1 },
    ],
    "2026-12-16",
  );

  it("has 13 weeks of 7 days, Monday first, the current week last", () => {
    expect(grid.cells).toHaveLength(91);
    expect(grid.cells[0]?.date).toBe("2026-09-21");
    const week = grid.cells.slice(84);
    expect(week[0]?.date).toBe("2026-12-14");
    expect(week[2]?.date).toBe("2026-12-16");
  });

  it("leaves the days after today empty", () => {
    expect(grid.cells.slice(87)).toEqual([null, null, null, null]);
  });

  it("clamps levels and fills days the API did not send", () => {
    const week = grid.cells.slice(84);
    expect(week.map((cell) => cell?.level)).toEqual([
      3,
      0,
      3,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(week[2]?.count).toBe(5);
    expect(grid.cells[1]).toMatchObject({ count: 0, level: 0 });
  });

  it("labels the columns where a month starts", () => {
    expect(grid.months).toEqual([
      { column: 0, month: 9 },
      { column: 2, month: 10 },
      { column: 6, month: 11 },
      { column: 11, month: 12 },
    ]);
  });
});

describe("streak", () => {
  const days = (counts: number[]) =>
    buildHeatGrid(
      counts.map((count, i) => ({
        date: `2026-12-${14 - i}`.replace(/-(\d)$/, "-0$1"),
        count,
        level: 1,
      })),
      "2026-12-14",
    ).cells;

  it("counts the days in a row up to today", () => {
    expect(streakOf(days([1, 2, 1, 0, 4]))).toBe(3);
  });

  it("keeps a run that ended yesterday", () => {
    expect(streakOf(days([0, 1, 1, 0, 1]))).toBe(2);
  });

  it("is zero without activity", () => {
    expect(streakOf(days([0, 0]))).toBe(0);
  });
});

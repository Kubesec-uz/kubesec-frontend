import type { Schemas } from "@kubesec/api-client";
import { isoDay } from "@kubesec/api-client/format";
import type { ActivityLevel } from "@kubesec/ui";

/** Dashboard heatmap: 13 weeks of 7 days, the current week last, weeks start on Monday. */
export const HEAT_WEEKS = 13;
export const HEAT_DAYS = 91;

export type HeatCell = { date: string; count: number; level: ActivityLevel };

export type HeatGrid = {
  /** Column-major: `cells[week * 7 + weekday]`, Monday first; `null` for days after today. */
  cells: (HeatCell | null)[];
  /** The columns where a month starts, with its number 1–12 (the first column always has one). */
  months: { column: number; month: number }[];
};

const DAY = 24 * 60 * 60 * 1000;

const parse = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
};
const format = (time: number) => new Date(time).toISOString().slice(0, 10);
/** 0 = Monday … 6 = Sunday. */
const weekday = (time: number) => (new Date(time).getUTCDay() + 6) % 7;

/** The API's `from` and `to`: the last 91 days up to today (Tashkent). */
export function heatRange(now: Date): { from: string; to: string } {
  const to = isoDay(now);
  return { from: format(parse(to) - (HEAT_DAYS - 1) * DAY), to };
}

const level = (value: number): ActivityLevel => Math.min(3, Math.max(0, value)) as ActivityLevel;

/** Lays the days out as 13 week columns ending with the week of `today` ("2026-12-16"). */
export function buildHeatGrid(days: Schemas["ActivityDay"][], today: string): HeatGrid {
  const end = parse(today);
  const first = end - weekday(end) * DAY - (HEAT_WEEKS - 1) * 7 * DAY;
  const known = new Map(days.map((day) => [day.date, day]));
  const cells = Array.from({ length: HEAT_WEEKS * 7 }, (_, i): HeatCell | null => {
    const time = first + i * DAY;
    if (time > end) return null;
    const date = format(time);
    const day = known.get(date);
    return { date, count: day?.count ?? 0, level: level(day?.level ?? 0) };
  });
  const months: HeatGrid["months"] = [];
  for (let column = 0; column < HEAT_WEEKS; column++) {
    const month = new Date(first + column * 7 * DAY).getUTCMonth() + 1;
    if (months.at(-1)?.month !== month) months.push({ column, month });
  }
  // Two labels in neighbouring columns would overlap: the first one gives way.
  if (months.length > 1 && months[1]!.column === 1) months.shift();
  return { cells, months };
}

/** Days in a row with activity up to today; a quiet today does not break a run that ran to yesterday. */
export function streakOf(cells: (HeatCell | null)[]): number {
  const days = cells.filter((cell): cell is HeatCell => cell !== null);
  let end = days.length - 1;
  if (days[end]?.count === 0) end -= 1;
  let streak = 0;
  for (let i = end; i >= 0 && days[i]!.count > 0; i--) streak += 1;
  return streak;
}

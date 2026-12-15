import { isoDay } from "@kubesec/api-client/format";

/** `month` is 1–12. */
export type YearMonth = { year: number; month: number };

const two = (n: number) => String(n).padStart(2, "0");

/** "2026-12" */
export const formatMonth = ({ year, month }: YearMonth) => `${year}-${two(month)}`;

/** Reads "2026-12"; anything else is the month of `now` in Tashkent. */
export function parseMonth(value: string | undefined, now: Date): YearMonth {
  const match =
    /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(value ?? "") ?? /^(\d{4})-(\d{2})/.exec(isoDay(now));
  return { year: Number(match![1]), month: Number(match![2]) };
}

/** First and last day of the month as the API's dates. */
export function monthRange(month: YearMonth): { from: string; to: string } {
  const days = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  return { from: `${formatMonth(month)}-01`, to: `${formatMonth(month)}-${two(days)}` };
}

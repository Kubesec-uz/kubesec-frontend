import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { isoDay } from "@kubesec/api-client/format";
import type { ActivityLevel } from "@kubesec/ui";
import { load } from "@/lib/api";
import { monthRange, type YearMonth } from "@/lib/month";

export { parseMonth } from "@/lib/month";

const levelsOf = (days: Schemas["ActivityDay"][]) =>
  days.map(({ level }) => Math.min(3, Math.max(0, level)) as ActivityLevel);

/** One heatmap level per day of the month. */
export async function monthActivity(month: YearMonth): Promise<ActivityLevel[]> {
  return levelsOf(
    await load((api) => api.GET("/api/v1/me/activity", { params: { query: monthRange(month) } })),
  );
}

/** The last 26 weeks, oldest day first. */
export async function halfYearActivity(now: Date): Promise<ActivityLevel[]> {
  const from = isoDay(new Date(now.getTime() - 181 * 24 * 60 * 60 * 1000));
  return levelsOf(
    await load((api) =>
      api.GET("/api/v1/me/activity", { params: { query: { from, to: isoDay(now) } } }),
    ),
  );
}

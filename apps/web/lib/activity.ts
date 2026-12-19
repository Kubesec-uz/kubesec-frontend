import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { isoDay } from "@kubesec/api-client/format";
import type { ActivityLevel } from "@kubesec/ui";
import { load } from "@/lib/api";
import { buildHeatGrid, heatRange } from "@/lib/heatmap";

const levelsOf = (days: Schemas["ActivityDay"][]) =>
  days.map(({ level }) => Math.min(3, Math.max(0, level)) as ActivityLevel);

/** The dashboard's 13 weeks, laid out as columns. */
export async function recentActivity(now: Date) {
  const days = await load((api) =>
    api.GET("/api/v1/me/activity", { params: { query: heatRange(now) } }),
  );
  return buildHeatGrid(days, isoDay(now));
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

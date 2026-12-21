import { AdminPageHeader, Badge, DataTable, EmptyState, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Content } from "@/components/content";
import { Panel, PanelRow } from "@/components/panel";
import { Loading, OverviewSkeleton } from "@/components/skeletons";
import { load, loadOptional } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { eventTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("overview");
  return { title: t("title") };
}

/** The chart's height in the design, px. */
const CHART = 180;

/**
 * AdminOverview.dc.html — /. Not shown, because the API has no such data: the month-on-month
 * change under the numbers and the report download. The lab clusters come from `GET /admin/labs`
 * (left out when that answers nothing).
 */
export default function OverviewPage() {
  const t = useTranslations("overview");
  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <Loading fallback={<OverviewSkeleton />}>
        <Overview />
      </Loading>
    </>
  );
}

async function Overview() {
  const [overview, labs, t, tp, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/overview")),
    loadOptional((api) => api.GET("/api/v1/admin/labs")),
    getTranslations("overview"),
    getTranslations("pools"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const liveLabs =
    overview.labSessions ??
    labs?.sessionsByState.reduce((sum, { count }) => sum + count, 0) ??
    null;
  const tiles = [
    { key: "users", value: f.number(overview.users) },
    { key: "subscriptions", value: f.number(overview.activeSubscriptions) },
    { key: "revenue", value: f.money(overview.revenueTiyin30d) },
    {
      key: "labSessions",
      value: liveLabs == null ? "—" : f.number(liveLabs),
    },
  ] as const;
  const months = overview.signupsByMonth.map(({ month, count }) => ({
    month,
    label: `${f.month(month)}: ${f.number(count)}`,
    count,
  }));
  const [first, last] = [months[0], months.at(-1)];
  const most = Math.max(1, ...months.map(({ count }) => count));

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {tiles.map(({ key, value }) => (
          <StatTile key={key} label={t(`stats.${key}`)} value={value} />
        ))}
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <Panel id="signups" title={t("signups")} className="box-content min-w-0 flex-[999_1_480px]">
          <div
            role="img"
            aria-label={months.map(({ label }) => label).join(", ")}
            className="flex items-end gap-2.5"
            style={{ height: CHART }}
          >
            {months.map(({ month, label, count }) => (
              <span
                key={month}
                title={label}
                className="bg-gradient-chart-bar flex-1 rounded-t-xs"
                style={{ height: Math.max(2, (count / most) * CHART) }}
              />
            ))}
          </div>
          <span aria-hidden="true" className="text-12 text-subtle flex justify-between">
            <span>{first ? f.month(first.month) : null}</span>
            <span>{last ? f.month(last.month) : null}</span>
          </span>
        </Panel>
        {labs?.pools.length ? (
          <Panel
            id="clusters"
            title={t("clusters")}
            className="box-content min-w-0 flex-[1_1_300px]"
          >
            {labs.pools.map((pool) => (
              <PanelRow key={pool.name}>
                <span className="font-mono">{pool.name}</span>
                <Badge tone={pool.healthy ? "green" : "danger"}>
                  {tp(pool.healthy ? "healthy" : "unhealthy")}
                </Badge>
              </PanelRow>
            ))}
          </Panel>
        ) : null}
      </div>
      {overview.recentEvents.length > 0 ? (
        <DataTable
          caption={t("events")}
          minWidth={600}
          rows={overview.recentEvents}
          rowKey={(_, i) => String(i)}
          columns={[
            {
              key: "text",
              header: t("columns.event"),
              className: primaryCell,
              // The API writes the sentence (in Uzbek until it says otherwise with `locale`).
              cell: (row) => <Content of={row}>{row.text}</Content>,
            },
            {
              key: "kind",
              header: t("columns.type"),
              cell: (row) => (
                <Badge tone={eventTone[row.kind]} className={cellBadge}>
                  {t(`eventTypes.${row.kind}`)}
                </Badge>
              ),
            },
            {
              key: "at",
              header: t("columns.time"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.at),
            },
          ]}
        />
      ) : (
        <EmptyState title={t("noEvents")} />
      )}
    </>
  );
}

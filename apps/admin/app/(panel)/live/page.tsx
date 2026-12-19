import { formatDateTime, formatNumber } from "@kubesec/api-client/format";
import { AdminPageHeader, Badge, DataTable, EmptyState, SearchInput, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { EmptyAction } from "@/components/empty-action";
import { FilterLinks } from "@/components/filter-links";
import { ActionButton } from "@/components/forms/action-button";
import { ProviderPanel } from "@/components/live/provider-panel";
import { ScheduleDialog } from "@/components/live/schedule-dialog";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { load, loadOptional } from "@/lib/api";
import { cancelLive, endLive } from "@/lib/actions/live";
import { filterLessons, LIVE_FILTERS, liveTone, parseLiveFilter } from "@/lib/live";
import { routes, withQuery } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("live");
  return { title: t("title") };
}

type Search = Promise<{ filter?: string; q?: string }>;

/** AdminLive.dc.html — /live: lessons with their state, the provider panel; no cost (D-76). */
export default function LivePage(props: { searchParams: Search }) {
  const t = useTranslations("live");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={LIVE_FILTERS.length} />}>
      <Live {...props} />
    </Loading>
  );
}

async function Live({ searchParams }: { searchParams: Search }) {
  const { filter: rawFilter, q = "" } = await searchParams;
  const filter = parseLiveFilter(rawFilter);
  const [lessons, stats, providers, channel, users, t] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/live", { params: { query: {} } })),
    load((api) => api.GET("/api/v1/admin/live/stats")),
    load((api) => api.GET("/api/v1/admin/live/providers")),
    loadOptional((api) => api.GET("/api/v1/admin/live/youtube")),
    loadOptional((api) => api.GET("/api/v1/admin/users", { params: { query: { limit: 100 } } })),
    getTranslations("live"),
  ]);
  const rows = filterLessons(lessons, filter, q);
  const available = providers.filter(({ available: on }) => on).map(({ provider }) => provider);
  const teachers = (users?.items ?? []).map(({ id, displayName }) => ({ id, name: displayName }));

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={<ScheduleDialog providers={available} teachers={teachers} />}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <StatTile label={t("stats.lessons")} value={formatNumber(stats.monthLessons)} />
        <StatTile label={t("stats.watch")} value={formatNumber(stats.watchMinutes)} />
        <StatTile
          label={t("stats.recordings")}
          value={t("stats.minutes", { n: formatNumber(stats.recordingMinutes) })}
          delta={t("stats.recordingCount", { n: stats.recordings })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <form action={routes.live} role="search" className="contents">
          {filter === "all" ? null : <input type="hidden" name="filter" value={filter} />}
          <SearchInput
            key={q}
            name="q"
            label={t("search")}
            placeholder={t("search")}
            defaultValue={q}
            wrapperClassName="min-w-[min(330px,100%)]"
          />
        </form>
        <FilterLinks
          label={t("filters")}
          items={LIVE_FILTERS.map((key) => ({
            key,
            label: t(`filter.${key}`),
            href: withQuery(routes.live, { q, filter: key === "all" ? undefined : key }),
            active: key === filter,
          }))}
        />
      </div>
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="box-content min-w-0 flex-[999_1_560px]">
          {rows.length ? (
            <DataTable
              caption={t("title")}
              minWidth={760}
              rows={rows}
              rowKey={(row) => row.id}
              columns={[
                {
                  key: "title",
                  header: t("columns.lesson"),
                  className: primaryCell,
                  cell: (row) => row.title,
                },
                {
                  key: "class",
                  header: t("columns.class"),
                  className: bodyCell,
                  cell: (row) => row.className ?? "—",
                },
                {
                  key: "date",
                  header: t("columns.date"),
                  className: bodyCell,
                  cell: (row) => formatDateTime(row.startsAt),
                },
                {
                  key: "state",
                  header: t("columns.state"),
                  cell: (row) => (
                    <Badge tone={liveTone[row.state]} className={cellBadge}>
                      {t(`state.${row.state}`)}
                    </Badge>
                  ),
                },
                {
                  key: "viewers",
                  header: t("columns.viewers"),
                  className: bodyCell,
                  cell: (row) => (row.peakViewers ? formatNumber(row.peakViewers) : "—"),
                },
                {
                  key: "actions",
                  header: t("columns.actions"),
                  hideHeader: true,
                  align: "right",
                  cell: (row) =>
                    row.state === "live" ? (
                      <ActionButton
                        variant="danger-outline"
                        size="compact"
                        run={endLive.bind(null, row.id)}
                        confirm={{ title: t("endTitle"), text: t("endText"), action: t("end") }}
                      >
                        {t("end")}
                      </ActionButton>
                    ) : row.state === "scheduled" ? (
                      <ActionButton
                        variant="outline"
                        size="compact"
                        run={cancelLive.bind(null, row.id)}
                        confirm={{
                          title: t("cancelTitle"),
                          text: t("cancelText"),
                          action: t("cancel"),
                        }}
                      >
                        {t("cancel")}
                      </ActionButton>
                    ) : null,
                },
              ]}
            />
          ) : (
            <EmptyState
              title={t("empty")}
              action={
                <EmptyAction filtered={filter !== "all" || q !== ""} listHref={routes.live} />
              }
            />
          )}
        </div>
        <ProviderPanel providers={providers} channel={channel} />
      </div>
    </>
  );
}

import {
  AdminPageHeader,
  Badge,
  DataTable,
  EmptyState,
  SearchInput,
  SegmentedNav,
  SegmentedNavLink,
  StatTile,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Content } from "@/components/content";
import { EmptyAction } from "@/components/empty-action";
import { ActionButton } from "@/components/forms/action-button";
import { ProviderPanel } from "@/components/live/provider-panel";
import { ScheduleDialog } from "@/components/live/schedule-dialog";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { load, loadOptional } from "@/lib/api";
import { cancelLive, endLive } from "@/lib/actions/live";
import { formatsFor } from "@/lib/format";
import {
  filterLessons,
  LIVE_FILTERS,
  liveTone,
  parseLiveFilter,
  parseYoutubeReturn,
} from "@/lib/live";
import { routes, withQuery } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("live");
  return { title: t("title") };
}

type Search = Promise<{ filter?: string; q?: string; youtube?: string; reason?: string }>;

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
  const { filter: rawFilter, q = "", youtube, reason } = await searchParams;
  const filter = parseLiveFilter(rawFilter);
  const [lessons, stats, providers, channel, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/live", { params: { query: {} } })),
    load((api) => api.GET("/api/v1/admin/live/stats")),
    load((api) => api.GET("/api/v1/admin/live/providers")),
    loadOptional((api) => api.GET("/api/v1/admin/live/youtube")),
    getTranslations("live"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const rows = filterLessons(lessons, filter, q);
  const available = providers.filter(({ available: on }) => on).map(({ provider }) => provider);

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={<ScheduleDialog providers={available} />}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <StatTile label={t("stats.lessons")} value={f.number(stats.monthLessons)} />
        <StatTile label={t("stats.watch")} value={f.number(stats.watchMinutes)} />
        <StatTile
          label={t("stats.recordings")}
          value={t("stats.minutes", { n: stats.recordingMinutes })}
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
        {/* AdminLive.dc.html draws these filters as the segmented tabs, not as filter pills. */}
        <SegmentedNav aria-label={t("filters")}>
          {LIVE_FILTERS.map((key) => (
            <SegmentedNavLink key={key} active={key === filter}>
              <Link href={withQuery(routes.live, { q, filter: key === "all" ? undefined : key })}>
                {t(`filter.${key}`)}
              </Link>
            </SegmentedNavLink>
          ))}
        </SegmentedNav>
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
                  cell: (row) => <Content of={row}>{row.title}</Content>,
                },
                {
                  key: "class",
                  header: t("columns.class"),
                  className: bodyCell,
                  cell: (row) =>
                    row.className ? <Content of={row}>{row.className}</Content> : "—",
                },
                {
                  key: "date",
                  header: t("columns.date"),
                  className: bodyCell,
                  cell: (row) => f.dateTime(row.startsAt),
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
                  cell: (row) => (row.peakViewers ? f.number(row.peakViewers) : "—"),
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
        <ProviderPanel
          providers={providers}
          channel={channel}
          returned={parseYoutubeReturn(youtube, reason)}
        />
      </div>
    </>
  );
}

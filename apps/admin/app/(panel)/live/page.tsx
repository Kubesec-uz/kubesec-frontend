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
import type { Schemas } from "@kubesec/api-client";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Content } from "@/components/content";
import { EmptyAction } from "@/components/empty-action";
import { ActionButton } from "@/components/forms/action-button";
import { ProviderPanel } from "@/components/live/provider-panel";
import { ScheduleDialog } from "@/components/live/schedule-dialog";
import { VideoDialog } from "@/components/live/video-dialog";
import { VideoProblems } from "@/components/live/video-problems";
import { VideoSettings } from "@/components/live/video-settings";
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
  const [lessons, stats, providers, channel, settings, problems, t, tv, locale] = await Promise.all(
    [
      load((api) => api.GET("/api/v1/admin/live", { params: { query: {} } })),
      load((api) => api.GET("/api/v1/admin/live/stats")),
      load((api) => api.GET("/api/v1/admin/live/providers")),
      loadOptional((api) => api.GET("/api/v1/admin/live/youtube")),
      load((api) => api.GET("/api/v1/admin/live/settings")),
      load((api) => api.GET("/api/v1/admin/live/video-problems")),
      getTranslations("live"),
      getTranslations("liveVideo"),
      getLocale(),
    ],
  );
  const f = formatsFor(locale);
  const rows = filterLessons(lessons, filter, q);
  const available = providers.filter(({ available: on }) => on).map(({ provider }) => provider);

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <ScheduleDialog providers={available} videoAfterLesson={settings.videoAfterLesson} />
        }
      />
      <VideoProblems problems={problems} />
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
              // Its buttons make this table up to 890px wide: between 760px and that it scrolls.
              className="@min-[760px]:overflow-x-auto @min-[900px]:overflow-clip"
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
                    <span className="flex flex-col items-start gap-1">
                      <Badge tone={liveTone[row.state]} className={cellBadge}>
                        {t(
                          row.state === "ended" && row.videoAfterLesson?.effective === "private"
                            ? "endedHidden"
                            : `state.${row.state}`,
                        )}
                      </Badge>
                      {row.videoAfterLesson && row.state !== "cancelled" ? (
                        <span className="text-12 text-subtle">
                          {t(row.videoAfterLesson.choice ? "videoOwn" : "videoDefault", {
                            value: tv(`privacy.${row.videoAfterLesson.effective}`),
                          })}
                        </span>
                      ) : null}
                    </span>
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
                  cell: (row) => (
                    <div className="flex flex-col items-end gap-2">
                      {row.videoAfterLesson ? (
                        <VideoDialog lesson={{ id: row.id, title: row.title, state: row.state }} />
                      ) : null}
                      <StateAction row={row} />
                    </div>
                  ),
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
        {/* A panel's 320px with its padding and border: the table beside it then scrolls sideways. */}
        <div className="flex min-w-0 flex-[1_1_366px] flex-col gap-[18px]">
          <ProviderPanel
            providers={providers}
            channel={channel}
            returned={parseYoutubeReturn(youtube, reason)}
          />
          {available.includes("youtube") ? (
            <VideoSettings current={settings.videoAfterLesson} />
          ) : null}
        </div>
      </div>
    </>
  );
}

/** Ends a lesson on air, cancels a planned one. */
function StateAction({ row }: { row: Schemas["AdminLiveLesson"] }) {
  const t = useTranslations("live");
  if (row.state === "live") {
    const hidden = row.videoAfterLesson?.effective === "private";
    return (
      <ActionButton
        variant="danger-outline"
        size="compact"
        run={endLive.bind(null, row.id)}
        confirm={{
          title: t("endTitle"),
          text: t(hidden ? "endTextHidden" : "endText"),
          action: t("end"),
        }}
      >
        {t("end")}
      </ActionButton>
    );
  }
  if (row.state !== "scheduled") return null;
  return (
    <ActionButton
      variant="outline"
      size="compact"
      run={cancelLive.bind(null, row.id)}
      confirm={{ title: t("cancelTitle"), text: t("cancelText"), action: t("cancel") }}
    >
      {t("cancel")}
    </ActionButton>
  );
}

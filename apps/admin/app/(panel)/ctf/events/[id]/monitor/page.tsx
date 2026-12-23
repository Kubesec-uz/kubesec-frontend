import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  AddEventHint,
  EventControls,
  HideChallengeButton,
  ScorerAction,
} from "@/components/ctf/event-parts";
import { MonitorRefresh } from "@/components/ctf/monitor-refresh";
import { Pager } from "@/components/pager";
import { Panel } from "@/components/panel";
import { load } from "@/lib/api";
import { loadCtfEvent } from "@/lib/ctf-data";
import { formatsFor, type Formats } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { uuidParam } from "@/lib/params";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { eventStateTone } from "@/lib/tones";

type Params = Promise<{ id: string }>;
type Search = Promise<{ cursor?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [event, t] = await Promise.all([
    loadCtfEvent((await params).id),
    getTranslations("ctf.monitor"),
  ]);
  return { title: `${t("title")} · ${event.title}` };
}

/**
 * /ctf/events/[id]/monitor — an event while it runs (step 20, D-19.62): solves and wrong flags
 * per challenge, the latest tries, what the engine noticed (a flag of another participant, a
 * burst of wrong flags), the instances started, the actions (hide a challenge, add a hint, move
 * the end, disqualify, write-ups), the full scoreboard, which is never frozen here, and the
 * submission log. A try is shown by who, what, when, right or wrong and its length: the API
 * keeps and sends neither the flag nor its hash. The page reads again every few seconds.
 */
export default async function CtfMonitorPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ id: raw }, { cursor }] = await Promise.all([params, searchParams]);
  const id = uuidParam(raw);
  const path = { params: { path: { id } } };
  const [event, monitor, board, log, t, tc, locale] = await Promise.all([
    loadCtfEvent(id),
    load((api) => api.GET("/api/v1/admin/ctf/events/{id}/monitor", path)),
    load((api) => api.GET("/api/v1/admin/ctf/events/{id}/scoreboard", path)),
    load((api) =>
      api.GET("/api/v1/admin/ctf/events/{id}/submissions", {
        params: { path: { id }, query: { cursor: cursor || undefined, limit: 50 } },
      }),
    ),
    getTranslations("ctf.monitor"),
    getTranslations("ctf"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const live = monitor.state === "running" || monitor.state === "frozen";

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={routes.ctfEvent(event.id)} className="hover:text-fg">
              {t("back")}
            </Link>
            <span lang="uz">{event.title}</span>
          </span>
        }
        actions={
          <Badge data-testid="event-state" tone={eventStateTone[monitor.state]}>
            {tc(`states.${monitor.state}`)}
          </Badge>
        }
      />
      {live && !cursor ? <MonitorRefresh /> : null}
      <ul aria-label={t("numbers")} className="m-0 flex list-none flex-wrap gap-3.5 p-0">
        {(
          [
            ["participants", monitor.participants],
            ["instances", monitor.instancesStarted],
            ["incidents", monitor.incidents.length],
          ] as const
        ).map(([key, value]) => (
          <li key={key} className="min-w-0 flex-[1_1_180px]">
            <StatTile label={t(`stats.${key}`)} value={f.number(value)} />
          </li>
        ))}
      </ul>
      <p className="text-13 text-subtle m-0">
        {t("times", { start: f.dateTime(event.startsAt), end: f.dateTime(event.endsAt) })}{" "}
        {tc("event.zone")}
      </p>

      <Panel id="monitor-challenges" title={t("challenges")}>
        {monitor.challenges.length ? (
          <DataTable
            caption={t("tables.challenges")}
            minWidth={680}
            rows={monitor.challenges}
            rowKey={(row) => row.id}
            columns={[
              {
                key: "title",
                header: t("cols.challenge"),
                className: primaryCell,
                cell: (row) => (
                  <span className="flex flex-wrap items-center gap-2">
                    <span lang="uz">{row.title}</span>
                    {row.hidden ? (
                      <Badge tone="warning" size="sm" className={cellBadge}>
                        {t("hidden")}
                      </Badge>
                    ) : null}
                  </span>
                ),
              },
              {
                key: "solves",
                header: t("cols.solves"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.number(row.solves),
              },
              {
                key: "wrong",
                header: t("cols.wrong"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.number(row.wrong),
              },
              {
                key: "rate",
                header: t("cols.wrongRate"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.percent(row.wrongRate),
              },
              {
                key: "action",
                header: t("cols.action"),
                cell: (row) => <HideChallengeButton eventId={event.id} challenge={row} />,
              },
            ]}
          />
        ) : (
          <p className="text-14 text-muted m-0">{t("noChallenges")}</p>
        )}
      </Panel>

      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel id="monitor-recent" title={t("recent")} className="min-w-0 flex-[999_1_520px]">
          <Submissions rows={monitor.recentSubmissions} caption={t("tables.recent")} f={f} />
        </Panel>
        <Panel id="monitor-incidents" title={t("incidents")} className="min-w-0 flex-[1_1_340px]">
          {monitor.incidents.length ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {monitor.incidents.map((incident) => (
                <li
                  key={incident.id}
                  data-incident={incident.kind}
                  className="border-line-warning bg-warning-soft text-14 text-body flex flex-col gap-1 rounded-lg border px-3.5 py-2.5"
                >
                  <span className="text-warning font-semibold">
                    {t(`incidentKinds.${incident.kind}`)}
                  </span>
                  <span>
                    {incident.kind === "shared_flag"
                      ? t.rich("sharedFlag", {
                          user: () => <b lang="uz">{incident.user}</b>,
                          other: () => <b lang="uz">{incident.otherUser ?? "—"}</b>,
                        })
                      : t.rich("wrongBurst", { user: () => <b lang="uz">{incident.user}</b> })}
                  </span>
                  <span className="text-13 text-subtle">
                    {incident.challenge ? (
                      <>
                        <span lang="uz">{incident.challenge}</span> ·{" "}
                      </>
                    ) : null}
                    <span className="font-mono">{f.dateTime(incident.at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-14 text-muted m-0">{t("noIncidents")}</p>
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel id="monitor-controls" title={t("controls")} className="min-w-0 flex-[1_1_340px]">
          <EventControls event={event} />
        </Panel>
        <Panel id="monitor-hint" title={t("hintTitle")} className="min-w-0 flex-[999_1_520px]">
          <AddEventHint eventId={event.id} challenges={monitor.challenges} />
        </Panel>
      </div>

      <Panel id="monitor-board" title={t("board")}>
        <p className="text-13 text-subtle m-0">{t("boardText")}</p>
        {board.rows.length ? (
          <DataTable
            caption={t("tables.board")}
            minWidth={820}
            rows={board.rows}
            rowKey={(row) => row.id}
            columns={[
              {
                key: "rank",
                header: t("cols.rank"),
                className: `${bodyCell} font-mono`,
                cell: (row) => (row.rank == null ? "—" : `#${row.rank}`),
              },
              {
                key: "name",
                header: t("cols.scorer"),
                className: primaryCell,
                cell: (row) => (
                  <span className="flex flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span lang="uz">{row.name}</span>
                      <span className="text-13 text-subtle font-normal">
                        {t(`scorer.${row.kind}`)}
                      </span>
                      {row.disqualified ? (
                        <Badge tone="danger" size="sm" className={cellBadge}>
                          {t("disqualified")}
                        </Badge>
                      ) : null}
                    </span>
                    {row.disqualifiedReason ? (
                      <span lang="uz" className="text-13 text-subtle font-normal wrap-anywhere">
                        {row.disqualifiedReason}
                      </span>
                    ) : null}
                  </span>
                ),
              },
              {
                key: "solves",
                header: t("cols.solves"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.number(row.solves),
              },
              {
                key: "first",
                header: t("cols.firstBloods"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.number(row.firstBloods),
              },
              {
                key: "hints",
                header: t("cols.hintCost"),
                align: "right",
                className: `${bodyCell} font-mono`,
                cell: (row) => f.number(row.hintCost),
              },
              {
                key: "points",
                header: t("cols.points"),
                align: "right",
                className: "text-green-light font-mono font-semibold",
                cell: (row) => f.number(row.points),
              },
              {
                key: "action",
                header: t("cols.action"),
                cell: (row) => <ScorerAction eventId={event.id} row={row} />,
              },
            ]}
          />
        ) : (
          <p className="text-14 text-muted m-0">{t("noScores")}</p>
        )}
      </Panel>

      <Panel id="log" title={t("log")}>
        <p className="text-13 text-subtle m-0">{t("logText")}</p>
        <Submissions rows={log.items} caption={t("tables.log")} f={f} />
        <Pager path={routes.ctfMonitor(event.id)} cursor={cursor} next={log.nextCursor} />
      </Panel>
    </>
  );
}

async function Submissions({
  rows,
  caption,
  f,
}: {
  rows: Schemas["SubmissionView"][];
  caption: string;
  f: Formats;
}) {
  const t = await getTranslations("ctf.monitor");
  if (rows.length === 0) return <p className="text-14 text-muted m-0">{t("noSubmissions")}</p>;
  return (
    <DataTable
      caption={caption}
      minWidth={620}
      rows={rows}
      rowKey={(row) => row.id}
      columns={[
        {
          key: "at",
          header: t("cols.at"),
          className: `${bodyCell} font-mono`,
          cell: (row) => f.dateTime(row.at),
        },
        {
          key: "user",
          header: t("cols.user"),
          className: primaryCell,
          cell: (row) => <span lang="uz">{row.user}</span>,
        },
        {
          key: "challenge",
          header: t("cols.challenge"),
          className: bodyCell,
          cell: (row) => <span lang="uz">{row.challenge}</span>,
        },
        {
          key: "result",
          header: t("cols.result"),
          cell: (row) => (
            <Badge tone={row.correct ? "green" : "muted"} className={cellBadge}>
              {row.correct ? t("correct") : t("wrong")}
            </Badge>
          ),
        },
        {
          key: "length",
          header: t("cols.length"),
          align: "right",
          className: `${bodyCell} font-mono`,
          cell: (row) => f.number(row.length),
        },
      ]}
    />
  );
}

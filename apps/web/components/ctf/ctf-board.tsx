import {
  Button,
  Card,
  cn,
  DataTable,
  FlipGroup,
  SegmentedNav,
  SegmentedNavLink,
  Stagger,
  StatTile,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { EmptyResults } from "@/components/empty-results";
import { NotAvailable } from "@/components/not-available";
import { load, loadOptional } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { nextEvent } from "@/lib/ctf";
import { routes } from "@/lib/routes";
import { EventList, EventStateBadge, EventTimes } from "./event-parts";

export const CTF_TABS = ["board", "competitions", "flags"] as const;
export type CtfTab = (typeof CTF_TABS)[number];

/** Podium places, left to right as drawn: #2, #1, #3. */
const PLACE = {
  1: {
    order: "order-2",
    min: "min-h-[250px]",
    tone: "text-warning border-warning",
    card: "border-line-warning bg-warning-soft",
  },
  2: {
    order: "order-1",
    min: "min-h-[210px]",
    tone: "text-silver border-silver",
    card: "border-line-strong bg-surface",
  },
  3: {
    order: "order-3",
    min: "min-h-[190px]",
    tone: "text-bronze border-bronze",
    card: "border-line-strong bg-surface",
  },
} as const;

const PERIODS = ["week", "month", "all"] as const;

/**
 * Leaderboard.dc.html — /ctf (`?period=week|month|all`), and /ctf/competitions opening on its
 * tab. The competitions are the published CTF events (step 20); the card over the tabs is the
 * one that runs now, else the next one, and is left out when there is none. The design's flag
 * counters and "my flags" list have no API: the counters are left out and the tab says that it
 * is not available. The design's flag and lab columns are left out, because the board does not
 * count them (docs/decisions.md).
 */
export async function CtfBoard({ tab, period: wanted }: { tab: CtfTab; period?: string }) {
  const period = PERIODS.find((id) => id === wanted) ?? "all";
  const [t, tc, f, board, listed] = await Promise.all([
    getTranslations("ctf"),
    getTranslations("common"),
    getLocale().then(formatters),
    load((api) => api.GET("/api/v1/leaderboard", { params: { query: { period, limit: 50 } } })),
    // The leaderboard does not depend on the CTF service: without it the tab says so.
    loadOptional((api) => api.GET("/api/v1/ctf/events")),
  ]);
  const events = listed ?? [];
  const current = nextEvent(events);
  const { items, me } = board;
  const podium = ([1, 2, 3] as const).flatMap((place) => {
    const row = items[place - 1];
    return row ? [{ ...row, place }] : [];
  });
  const rows = items.slice(3);
  // The learner's own place is always shown, also when it is further down.
  if (me?.rank && !items.some((row) => row.isMe)) {
    rows.push({ rank: me.rank, kube: me.kube, userId: "me", displayName: null, isMe: true });
  }
  // The order on screen: when another period changes it, the places slide (<FlipGroup>).
  const order = [...podium.map((row) => `p:${row.userId}`), ...rows.map((row) => row.userId)];
  const stats = [
    {
      key: "rank",
      value: me?.rank ? t("rankValue", { rank: f.number(me.rank) }) : t("noRank"),
      green: false,
    },
    { key: "kube", value: f.number(me?.kube ?? 0), green: true },
  ] as const;

  return (
    <>
      <div className="bg-app-hero-warning">
        <LearnerHeader />
        <section
          aria-labelledby="ctf-title"
          className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-6 pb-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h1 id="ctf-title" className="font-heading text-32 text-fg m-0 font-bold">
                {t("title")}
              </h1>
              <p className="text-16 text-muted m-0">{t("subtitle")}</p>
            </div>
            <SegmentedNav variant="light" aria-label={t("periodLabel")}>
              {PERIODS.map((id) => (
                <SegmentedNavLink key={id} active={id === period}>
                  <Link href={`${routes.ctf}?period=${id}`} scroll={false}>
                    {t(`periods.${id}`)}
                  </Link>
                </SegmentedNavLink>
              ))}
            </SegmentedNav>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            {current ? (
              <Card
                tone="panel"
                radius="xl"
                asChild
                className="border-line-warning box-content flex min-w-0 flex-[999_1_560px] flex-wrap items-center justify-between gap-[18px] p-6"
              >
                <section aria-labelledby="ctf-current-title">
                  <div className="flex min-w-0 flex-col gap-2.5">
                    <span className="text-12 tracking-8 text-warning font-semibold">
                      {current.state === "scheduled" ? t("upcoming") : t("active")}
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2
                        id="ctf-current-title"
                        className="font-heading text-26 text-fg m-0 font-bold [overflow-wrap:anywhere]"
                      >
                        {current.title}
                      </h2>
                      <EventStateBadge state={current.state} />
                    </div>
                    <EventTimes event={current} />
                  </div>
                  <Button asChild variant="light" className="text-14 px-[25px] py-[13px]">
                    <Link href={routes.ctfEvent(current.slug)}>{t("enter")}</Link>
                  </Button>
                </section>
              </Card>
            ) : null}
            <Card
              tone="panel"
              radius="xl"
              asChild
              className="box-content grid min-w-0 flex-[1_1_300px] grid-cols-2 gap-4 p-5"
            >
              <section aria-label={t("statsTitle")}>
                {stats.map((stat) => (
                  <StatTile
                    key={stat.key}
                    boxed={false}
                    size="md"
                    label={t(`stats.${stat.key}`)}
                    value={stat.value}
                    valueTone={stat.green ? "green" : "fg"}
                  />
                ))}
              </section>
            </Card>
          </div>
        </section>
      </div>
      <Tabs defaultValue={tab} variant="nav" size="lg" tone="warning" asChild>
        <main>
          <div className="border-line border-y">
            <TabsList aria-label={t("tabsLabel")} className="max-w-page mx-auto box-content px-6">
              {CTF_TABS.map((key) => (
                <TabsTrigger key={key} value={key}>
                  {t(`tabs.${key}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <FlipGroup asChild watch={order.join(" ")}>
            <TabsContent
              value="board"
              className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-7 pb-16"
            >
              {items.length === 0 ? <EmptyResults title={t("empty")} /> : null}
              {/* The places rise one after another, #1 first; the learner's own lights up once. */}
              <Stagger asChild when="view">
                <ol
                  aria-label={t("podiumLabel")}
                  className="m-0 grid list-none grid-cols-3 items-end gap-4 p-0"
                >
                  {podium.map((row) => {
                    const style = PLACE[row.place];
                    return (
                      <li
                        key={row.userId}
                        data-flip={`p:${row.userId}`}
                        className={cn(
                          "box-content flex flex-col items-center justify-end gap-2.5 rounded-xl border p-[22px] text-center max-md:px-2",
                          style.order,
                          style.min,
                          style.card,
                          row.isMe && "motion-highlight",
                        )}
                      >
                        <span className={cn("font-heading text-30 font-bold", style.tone)}>
                          #{row.rank}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn("bg-line size-[60px] rounded-full border-2", style.tone)}
                        />
                        {/* Wraps on narrow screens (the design's names overflow at 390px). */}
                        <span
                          lang={!row.isMe && row.displayName ? CONTENT_LANG : undefined}
                          className="text-16 text-fg font-semibold [overflow-wrap:anywhere]"
                        >
                          {row.isMe ? t("you") : (row.displayName ?? tc("anonymous"))}
                        </span>
                        <span className="text-13 text-green-light font-mono font-medium">
                          {t("kube", { n: row.kube })}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </Stagger>
              {rows.length > 0 ? (
                <DataTable
                  variant="leaderboard"
                  caption={t("tableCaption")}
                  minWidth={420}
                  rows={rows}
                  rowKey={(row) => row.userId}
                  rowFlip={(row) => row.userId}
                  stagger="view"
                  rowClassName={(row) =>
                    row.isMe ? "bg-accent-soft *:motion-highlight" : undefined
                  }
                  columns={[
                    {
                      key: "rank",
                      header: t("cols.rank"),
                      cell: (row) => `#${row.rank}`,
                      className: "text-14 text-subtle font-mono font-semibold",
                    },
                    {
                      key: "user",
                      header: t("cols.user"),
                      cell: (row) =>
                        row.isMe ? (
                          t("you")
                        ) : row.displayName ? (
                          <span lang={CONTENT_LANG}>{row.displayName}</span>
                        ) : (
                          tc("anonymous")
                        ),
                      className: "text-fg",
                    },
                    {
                      key: "kube",
                      header: t("cols.kube"),
                      cell: (row) => f.number(row.kube),
                      align: "right",
                      className: "text-green-light font-mono",
                    },
                  ]}
                />
              ) : null}
            </TabsContent>
          </FlipGroup>
          <TabsContent
            value="competitions"
            className="max-w-page mx-auto box-content px-6 pt-7 pb-16"
          >
            {listed === null ? (
              <NotAvailable />
            ) : events.length === 0 ? (
              <EmptyResults title={t("noEvents")} />
            ) : (
              <EventList events={events} />
            )}
          </TabsContent>
          <TabsContent value="flags" className="max-w-page mx-auto box-content px-6 pt-7 pb-16">
            <NotAvailable />
          </TabsContent>
        </main>
      </Tabs>
    </>
  );
}

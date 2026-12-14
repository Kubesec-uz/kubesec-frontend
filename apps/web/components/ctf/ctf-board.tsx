import {
  Button,
  Card,
  cn,
  DataTable,
  SegmentedControl,
  SegmentedControlItem,
  StatTile,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LearnerHeader } from "@/components/app/learner-header";
import { EmptyResults } from "@/components/empty-results";
import { playLabHref } from "@/components/play/play-hero";
import { activeCompetition, boardRows, myCtfStats, podium } from "@/lib/mock/ctf";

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

/**
 * Leaderboard.dc.html — /ctf, and /ctf/competitions opening on its tab. The period switch
 * changes nothing until rankings come from the API; "MUSOBAQALAR" and "MENING BAYROQLARIM"
 * have no content in the design and show the agreed empty state.
 */
export async function CtfBoard({ tab }: { tab: CtfTab }) {
  const t = await getTranslations("ctf");
  const periods = t.raw("periods") as string[];
  const stats = [
    { key: "rank", value: t("rankValue", { rank: myCtfStats.rank }), green: false },
    { key: "kube", value: myCtfStats.kube, green: true },
    { key: "flags", value: myCtfStats.flags, green: false },
    { key: "competitions", value: myCtfStats.competitions, green: false },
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
            <SegmentedControl aria-label={t("periodLabel")} defaultValue="0">
              {periods.map((period, i) => (
                <SegmentedControlItem key={period} value={String(i)}>
                  {period}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            <Card
              tone="panel"
              radius="xl"
              className="border-line-warning box-content flex min-w-0 flex-[999_1_560px] flex-wrap items-center justify-between gap-[18px] p-6"
            >
              <div className="flex flex-col gap-2">
                <span className="text-12 tracking-8 text-warning font-semibold">{t("active")}</span>
                <h2 className="font-heading text-26 text-fg m-0 font-bold">
                  {activeCompetition.name}
                </h2>
                <p className="text-14 text-muted m-0">
                  {t("activeText", {
                    flags: activeCompetition.flags,
                    time: activeCompetition.timeLeft,
                  })}
                </p>
              </div>
              <Button asChild variant="light" className="text-14 px-[25px] py-[13px]">
                <Link href={playLabHref}>{t("enter")}</Link>
              </Button>
            </Card>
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
          <TabsContent
            value="board"
            className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-7 pb-16"
          >
            <ol
              aria-label={t("podiumLabel")}
              className="m-0 grid list-none grid-cols-3 items-end gap-4 p-0"
            >
              {podium.map((place) => {
                const style = PLACE[place.rank];
                return (
                  <li
                    key={place.rank}
                    className={cn(
                      "box-content flex flex-col items-center justify-end gap-2.5 rounded-xl border p-[22px] text-center max-md:px-2",
                      style.order,
                      style.min,
                      style.card,
                    )}
                  >
                    <span className={cn("font-heading text-30 font-bold", style.tone)}>
                      #{place.rank}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn("bg-line size-[60px] rounded-full border-2", style.tone)}
                    />
                    {/* Wraps on narrow screens (the design's names overflow at 390px). */}
                    <span className="text-16 text-fg font-semibold [overflow-wrap:anywhere]">
                      {place.name}
                    </span>
                    <span className="text-13 text-green-light font-mono font-medium">
                      {t("kube", { n: place.kube })}
                    </span>
                  </li>
                );
              })}
            </ol>
            <DataTable
              variant="leaderboard"
              caption={t("tableCaption")}
              rows={boardRows}
              rowKey={(row) => row.rank}
              rowClassName={(row) => (row.name === null ? "bg-accent-soft" : undefined)}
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
                  cell: (row) => row.name ?? t("you"),
                  className: "text-fg",
                },
                { key: "flags", header: t("cols.flags"), className: "text-muted" },
                { key: "labs", header: t("cols.labs"), className: "text-muted" },
                {
                  key: "kube",
                  header: t("cols.kube"),
                  align: "right",
                  className: "text-green-light font-mono",
                },
              ]}
            />
          </TabsContent>
          {(["competitions", "flags"] as const).map((key) => (
            <TabsContent
              key={key}
              value={key}
              className="max-w-page mx-auto box-content px-6 pt-7 pb-16"
            >
              <EmptyResults />
            </TabsContent>
          ))}
        </main>
      </Tabs>
    </>
  );
}

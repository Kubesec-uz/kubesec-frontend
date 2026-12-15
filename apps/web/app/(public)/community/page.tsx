import { formatDate, formatNumber } from "@kubesec/api-client/format";
import { Button, DataTable, Tabs, TabsContent, TabsList, TabsTrigger } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EmptyResults } from "@/components/empty-results";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { contact } from "@/lib/content/contact";
import { routes } from "@/lib/routes";

const TABS = ["events", "forum", "ctf"] as const;

const rankColor = (rank: number) =>
  rank === 1 ? "text-warning" : rank <= 3 ? "text-accent" : "text-subtle";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("community");
  return { title: t("title") };
}

/** Community.dc.html — events, forum and CTF table in tabs. */
export default async function CommunityPage() {
  const t = await getTranslations("community");
  const tc = await getTranslations("common");
  const [events, threads, board] = await Promise.all([
    load((api) => api.GET("/api/v1/events")),
    load((api) => api.GET("/api/v1/threads", { params: { query: { limit: 50 } } })),
    load((api) =>
      api.GET("/api/v1/leaderboard", { params: { query: { period: "all", limit: 10 } } }),
    ),
  ]);

  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-8 px-6 pt-14 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex max-w-[640px] flex-col gap-3">
            <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
            <h1 className="font-heading text-48 text-fg m-0 font-bold">{t("title")}</h1>
            <p className="text-17 text-subtle m-0 leading-[1.6]">{t("lead")}</p>
          </div>
          <Button asChild size="lg" className="px-[21px] py-[13px]">
            <a href={contact.telegramGroupUrl}>{t("telegram")}</a>
          </Button>
        </div>

        <Tabs defaultValue="events" size="md" className="flex flex-col gap-8">
          <TabsList aria-label={t("tabsLabel")}>
            {TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                {t(`tabs.${tab}`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="events">
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5 p-0">
              {events.map((event) => (
                <li key={event.id}>
                  <article className="rounded-card border-line bg-card flex h-full flex-col gap-3 border p-6">
                    <div className="text-13 flex justify-between gap-3 font-mono font-medium">
                      <span className="text-accent">{t(`eventKinds.${event.kind}`)}</span>
                      <span className="text-subtle">{formatDate(event.startsAt)}</span>
                    </div>
                    <h2 className="font-heading text-21 text-fg m-0 font-semibold">
                      {event.title}
                    </h2>
                    <p className="text-15 text-subtle m-0 leading-[1.6]">{event.description}</p>
                    <span className="text-14 text-body">{event.place}</span>
                    <Link
                      href={routes.register}
                      className="rounded-input border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg mt-1 border p-3 text-center"
                    >
                      {t("register")}
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
            {events.length === 0 ? <EmptyResults title={t("noEvents")} /> : null}
          </TabsContent>

          <TabsContent value="forum">
            {threads.items.length === 0 ? <EmptyResults title={t("noThreads")} /> : null}
            <ul className="rounded-card border-line m-0 flex list-none flex-col overflow-hidden border p-0">
              {threads.items.map((thread) => (
                <li
                  key={thread.id}
                  className="border-line bg-card text-body-alt flex flex-wrap items-center justify-between gap-3 border-b px-[22px] py-[18px]"
                >
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-16 font-medium">{thread.title}</span>
                    <span className="text-12 text-accent font-mono font-medium">#{thread.tag}</span>
                  </div>
                  <span className="text-13 text-subtle">{t("replies", { n: thread.replies })}</span>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="ctf">
            {board.items.length === 0 ? (
              <EmptyResults title={t("noBoard")} />
            ) : (
              <DataTable
                variant="community"
                caption={t("tabs.ctf")}
                minWidth={420}
                rows={board.items}
                rowKey={(row) => row.userId}
                columns={[
                  {
                    key: "rank",
                    header: t("colRank"),
                    cell: (row) => (
                      <span className={`text-14 font-mono font-semibold ${rankColor(row.rank)}`}>
                        #{row.rank}
                      </span>
                    ),
                  },
                  {
                    key: "displayName",
                    header: t("colUser"),
                    className: "text-body-alt",
                    cell: (row) => row.displayName ?? tc("anonymous"),
                  },
                  {
                    key: "kube",
                    header: t("colScore"),
                    align: "right",
                    className: "font-mono text-fg",
                    cell: (row) => formatNumber(row.kube),
                  },
                ]}
              />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}

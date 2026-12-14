import { Button, DataTable, Tabs, TabsContent, TabsList, TabsTrigger } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { PageGlow } from "@/components/page-glow";
import { communityBoard, communityEvents, communityThreads } from "@/lib/mock/community";
import { contact } from "@/lib/mock/contact";
import { routes } from "@/lib/navigation";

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
              {communityEvents.map((event) => (
                <li key={event.title}>
                  <article className="rounded-card border-line bg-card flex h-full flex-col gap-3 border p-6">
                    <div className="text-13 flex justify-between gap-3 font-mono font-medium">
                      <span className="text-accent">{event.type}</span>
                      <span className="text-subtle">{event.date}</span>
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
          </TabsContent>

          <TabsContent value="forum">
            <ul className="rounded-card border-line m-0 flex list-none flex-col overflow-hidden border p-0">
              {communityThreads.map((thread) => (
                <li
                  key={thread.title}
                  className="border-line bg-card text-body-alt flex flex-wrap items-center justify-between gap-3 border-b px-[22px] py-[18px]"
                >
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-16 font-medium">{thread.title}</span>
                    <span className="text-12 text-accent font-mono font-medium">{thread.tag}</span>
                  </div>
                  <span className="text-13 text-subtle">{t("replies")}</span>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="ctf">
            <DataTable
              variant="community"
              caption={t("tabs.ctf")}
              minWidth={560}
              rows={communityBoard}
              rowKey={(row) => String(row.rank)}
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
                { key: "user", header: t("colUser"), className: "text-body-alt" },
                { key: "solved", header: t("colSolved"), className: "text-subtle" },
                {
                  key: "score",
                  header: t("colScore"),
                  align: "right",
                  className: "font-mono text-fg",
                },
              ]}
            />
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}

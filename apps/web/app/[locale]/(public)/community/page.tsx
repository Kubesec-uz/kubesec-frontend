import { Button, DataTable, TabsContent } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { CommunityTabs } from "@/components/community/community-tabs";
import { NewThread } from "@/components/community/new-thread";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { PageGlow } from "@/components/page-glow";
import { loadOptional } from "@/lib/api";
import { normalizeTag } from "@/lib/community";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { contact } from "@/lib/content/contact";
import { COMMUNITY_TABS, communityHref, loginHref, routes, type CommunityTab } from "@/lib/routes";

/** Threads on one page of the forum; "Keyingi sahifa" opens the next ones. */
const THREADS_PAGE = 20;

type Search = Promise<{ tab?: string; tag?: string; cursor?: string }>;

const rankColor = (rank: number) =>
  rank === 1 ? "text-warning" : rank <= 3 ? "text-accent" : "text-subtle";

const tabOf = (value?: string): CommunityTab =>
  COMMUNITY_TABS.find((tab) => tab === value) ?? "events";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("community");
  return { title: t("title"), description: t("lead") };
}

/**
 * Community.dc.html — events, forum and CTF table in tabs. Each tab loads on its own: one API that
 * does not answer shows an error in its tab, the others still work.
 */
export default async function CommunityPage({ searchParams }: { searchParams: Search }) {
  const query = await searchParams;
  const tab = tabOf(query.tab);
  // A tag that core-api would refuse is ignored rather than turned into an error.
  const tag = normalizeTag(query.tag ?? "") ?? undefined;
  const cursor = query.cursor || undefined;
  const forum = { tag, cursor };

  const [t, tc, f, user, events, threads, board] = await Promise.all([
    getTranslations("community"),
    getTranslations("common"),
    getLocale().then(formatters),
    getSessionUser(),
    loadOptional((api) => api.GET("/api/v1/events")),
    loadOptional((api) =>
      api.GET("/api/v1/threads", { params: { query: { limit: THREADS_PAGE, tag, cursor } } }),
    ),
    loadOptional((api) =>
      api.GET("/api/v1/leaderboard", { params: { query: { period: "all", limit: 10 } } }),
    ),
  ]);

  const failed = (which: CommunityTab) => (
    <EmptyResults
      title={t("loadError.title")}
      description={t(`loadError.${which}`)}
      action={<EmptyLink href={communityHref(which, forum)}>{t("reload")}</EmptyLink>}
    />
  );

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
          {contact.telegramGroupUrl ? (
            <Button asChild size="lg" className="px-[21px] py-[13px]">
              <a href={contact.telegramGroupUrl} rel="noopener noreferrer" target="_blank">
                {t("telegram")}
              </a>
            </Button>
          ) : null}
        </div>

        <CommunityTabs
          initial={tab}
          forum={forum}
          label={t("tabsLabel")}
          labels={{ events: t("tabs.events"), forum: t("tabs.forum"), ctf: t("tabs.ctf") }}
        >
          <TabsContent value="events">
            {events === null ? (
              failed("events")
            ) : events.length === 0 ? (
              <EmptyResults title={t("noEvents")} />
            ) : (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-5 p-0">
                {events.map((event) => (
                  <li key={event.id}>
                    <article className="rounded-card border-line bg-card flex h-full flex-col gap-3 border p-6">
                      <div className="text-13 flex justify-between gap-3 font-mono font-medium">
                        <span className="text-accent">{t(`eventKinds.${event.kind}`)}</span>
                        <span className="text-subtle">{f.date(event.startsAt)}</span>
                      </div>
                      <h2
                        lang={contentLang(event)}
                        className="font-heading text-21 text-fg m-0 font-semibold"
                      >
                        {event.title}
                      </h2>
                      <p
                        lang={contentLang(event)}
                        className="text-15 text-subtle m-0 leading-[1.6]"
                      >
                        {event.description}
                      </p>
                      <span lang={contentLang(event)} className="text-14 text-body">
                        {event.place}
                      </span>
                      {/* There is no sign-up for an event yet: the button signs up for KubeSec. */}
                      {user ? null : (
                        <Link
                          href={routes.register}
                          className="rounded-input border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg mt-1 border p-3 text-center"
                        >
                          {t("register")}
                        </Link>
                      )}
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="forum" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {tag ? (
                <p className="text-15 text-body m-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-fg font-medium">{t("tagged", { tag })}</span>
                  <Link
                    href={communityHref("forum")}
                    className="text-14 text-accent hover:text-accent-hover"
                  >
                    {t("allThreads")}
                  </Link>
                </p>
              ) : (
                <span />
              )}
              {user ? (
                <NewThread />
              ) : (
                <Link
                  href={loginHref(communityHref("forum"))}
                  className="text-15 text-accent hover:text-accent-hover"
                >
                  {t("signInToAsk")}
                </Link>
              )}
            </div>
            {threads === null ? (
              failed("forum")
            ) : threads.items.length === 0 ? (
              <EmptyResults
                title={t(tag ? "noTagged" : "noThreads")}
                action={
                  tag || cursor ? (
                    <EmptyLink href={communityHref("forum")}>{t("allThreads")}</EmptyLink>
                  ) : undefined
                }
              />
            ) : (
              <ul
                aria-label={t("threadsLabel")}
                className="rounded-card border-line m-0 flex list-none flex-col overflow-hidden border p-0"
              >
                {threads.items.map((thread) => (
                  <li
                    key={thread.id}
                    className="border-line bg-card text-body-alt relative flex flex-wrap items-center justify-between gap-3 border-b px-[22px] py-[18px] last:border-b-0"
                  >
                    <div className="flex min-w-0 flex-col gap-1.5">
                      {/* The title's link covers the row; the tag stays a link of its own. */}
                      <Link
                        href={routes.thread(thread.id)}
                        lang={contentLang(thread)}
                        className="text-16 text-body-alt hover:text-fg focus-visible:outline-accent font-medium break-words after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {thread.title}
                      </Link>
                      <Link
                        href={communityHref("forum", { tag: thread.tag })}
                        className="text-12 text-accent hover:text-accent-hover relative self-start font-mono font-medium"
                      >
                        #{thread.tag}
                      </Link>
                    </div>
                    <span className="text-13 text-subtle">
                      {t("replies", { n: thread.replies })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {threads && (cursor || threads.nextCursor) ? (
              <nav
                aria-label={t("threadsLabel")}
                className="text-14 flex flex-wrap justify-between gap-3"
              >
                {cursor ? (
                  <Link
                    href={communityHref("forum", { tag })}
                    className="text-accent hover:text-accent-hover"
                  >
                    {t("firstPage")}
                  </Link>
                ) : (
                  <span />
                )}
                {threads.nextCursor ? (
                  <Link
                    href={communityHref("forum", { tag, cursor: threads.nextCursor })}
                    rel="next"
                    className="text-accent hover:text-accent-hover"
                  >
                    {t("nextPage")}
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </TabsContent>

          <TabsContent value="ctf">
            {board === null ? (
              failed("ctf")
            ) : board.items.length === 0 ? (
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
                    cell: (row) => f.number(row.kube),
                  },
                ]}
              />
            )}
          </TabsContent>
        </CommunityTabs>
      </main>
    </>
  );
}

import { Breadcrumb, PageBlocks } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { ChallengeBoard } from "@/components/ctf/challenge-board";
import { CtfLive } from "@/components/ctf/ctf-live";
import { EventFacts, EventStateBadge, EventTimes } from "@/components/ctf/event-parts";
import { JoinPanel, TeamPanel } from "@/components/ctf/join-panel";
import { Scoreboard } from "@/components/ctf/scoreboard";
import { EmptyResults } from "@/components/empty-results";
import { Link } from "@/i18n/navigation";
import { load, loadOptional } from "@/lib/api";
import { hasStarted } from "@/lib/ctf";
import { slugParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ event: string }>;

const getEvent = cache((raw: string) => {
  const slug = slugParam(raw);
  return load((api) => api.GET("/api/v1/ctf/events/{slug}", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const [event, t] = await Promise.all([getEvent((await params).event), getTranslations("ctf")]);
  return { title: `${event.title} · ${t("title")}` };
}

/**
 * /ctf/[event] — a CTF event (step 20, not in the design): its state and times, the way in
 * (join, team), the challenges once it has started, and the scoreboard, which follows the
 * event's stream. Before the start a learner sees the card only: no challenge names, no counts.
 */
export default async function CtfEventPage({ params }: { params: Params }) {
  const [event, t, tc] = await Promise.all([
    getEvent((await params).event),
    getTranslations("ctfEvent"),
    getTranslations("common"),
  ]);
  const { me, slug } = event;
  const started = hasStarted(event.state);
  // The board and the stream of an `everyone` event are for any signed-in user; of a class or
  // an invite event for its participants (backend D-234).
  const watches = event.access === "everyone" || me.joined;
  const board =
    started && watches
      ? await loadOptional((api) =>
          api.GET("/api/v1/ctf/events/{slug}/scoreboard", { params: { path: { slug } } }),
        )
      : null;
  const challenges = event.challenges ?? null;
  const teamNeeded = event.mode === "teams" && me.joined && !me.team;

  return (
    <>
      <div className="bg-app-hero-warning">
        <LearnerHeader />
        <section
          aria-labelledby="ctf-event-title"
          className="max-w-page mx-auto box-content flex flex-col gap-4 px-6 pt-6 pb-9"
        >
          <Breadcrumb
            label={tc("breadcrumb")}
            renderLink={(href, children) => (
              <Link href={href} className="hover:text-fg text-inherit">
                {children}
              </Link>
            )}
            items={[{ label: t("crumb"), href: routes.ctfCompetitions }, { label: event.title }]}
          />
          <div className="flex flex-wrap items-center gap-3">
            <h1
              id="ctf-event-title"
              className="font-heading text-32 text-fg m-0 min-w-0 font-bold [overflow-wrap:anywhere]"
            >
              {event.title}
            </h1>
            <EventStateBadge state={event.state} />
          </div>
          <EventFacts event={event} />
          <EventTimes event={event} />
          {watches && event.state !== "finished" ? <CtfLive slug={slug} /> : null}
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-9 px-6 pt-8 pb-16">
        {event.description?.length ? (
          <section aria-label={t("about")} className="max-w-[820px]">
            <PageBlocks
              blocks={[{ type: "richText", nodes: event.description }]}
              labels={{ photo: "" }}
              idPrefix="ctf-event"
            />
          </section>
        ) : null}
        {me.disqualified ? (
          <p
            role="note"
            className="border-line-danger bg-danger-soft text-14 text-danger m-0 rounded-lg border px-4 py-3"
          >
            {t("disqualified")}
          </p>
        ) : null}
        {!me.joined && event.state !== "finished" ? (
          <JoinPanel slug={slug} access={event.access} />
        ) : null}
        {event.mode === "teams" && me.joined ? (
          <TeamPanel
            slug={slug}
            team={me.team ?? null}
            maxTeamSize={event.maxTeamSize ?? null}
            open={event.state !== "finished"}
          />
        ) : null}
        <section aria-labelledby="ctf-challenges-title" className="flex flex-col gap-4">
          <h2 id="ctf-challenges-title" className="font-heading text-24 text-fg m-0 font-bold">
            {t("challenges")}
          </h2>
          {challenges?.length ? (
            <>
              {teamNeeded ? <p className="text-14 text-warning m-0">{t("teamFirst")}</p> : null}
              {event.state === "finished" ? (
                <p className="text-14 text-muted m-0">
                  {event.writeupsOpen ? t("finishedWriteups") : t("finished")}
                </p>
              ) : null}
              <ChallengeBoard slug={slug} challenges={challenges} />
            </>
          ) : (
            <EmptyResults
              title={!started ? t("notStarted") : !me.joined ? t("joinToSee") : t("noChallenges")}
            />
          )}
        </section>
        {started && watches ? (
          <section aria-labelledby="ctf-board-title" className="flex flex-col gap-4">
            <h2 id="ctf-board-title" className="font-heading text-24 text-fg m-0 font-bold">
              {t("board.title")}
            </h2>
            {board ? <Scoreboard board={board} /> : <EmptyResults title={t("board.unavailable")} />}
          </section>
        ) : null}
      </main>
    </>
  );
}

import type { Schemas } from "@kubesec/api-client";
import { Button, Card } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { EventStateBadge, EventTimes } from "@/components/ctf/event-parts";
import { loadOptional } from "@/lib/api";
import { nextEvent } from "@/lib/ctf";
import { getLearner } from "@/lib/learner";
import { routes } from "@/lib/routes";
import { ClusterStart, PlayStartButton } from "./play-start";
import { PlayTabs } from "./play-tabs";

/**
 * Playgrounds.dc.html above the tab strip: greeting, the start cards and /play's strip, on
 * "Erkin muhitlar" (/play/free and /play/servers). Its own "LAB MUHITLARI / SERVERLARIM" strip
 * became the sub-navigation under it (`PlayEnvNav`). The third card is the CTF event that runs
 * now, else the next one (step 20); without one there is no card. The design's place and flag
 * counters have no API and are left out.
 */
export async function PlayHero({ playgrounds }: { playgrounds: Schemas["PlaygroundCard"][] }) {
  const [learner, t, events] = await Promise.all([
    getLearner(),
    getTranslations("play"),
    loadOptional((api) => api.GET("/api/v1/ctf/events")),
  ]);
  const event = nextEvent(events ?? []);
  const block = "w-full py-[11px] text-14";
  // The board's cluster sizes are the Kubernetes playgrounds; its server is the first Linux one.
  const clusters = playgrounds.filter((item) => item.kind === "k8s");
  const server = playgrounds.find((item) => item.kind === "linux") ?? null;

  return (
    <>
      <div className="bg-app-hero-success">
        <LearnerHeader />
        <section
          aria-labelledby="play-title"
          className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-6"
        >
          <div className="flex flex-col gap-1.5">
            <h1 id="play-title" className="font-heading text-32 text-fg m-0 font-bold">
              {t("welcome", { name: learner.name })}
            </h1>
            <p className="text-16 text-muted m-0">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            <StartCard title={t("cluster.title")} meta={t("cluster.meta")}>
              <ClusterStart
                clusters={clusters}
                label={t("cluster.launch")}
                sizeLabel={t("cluster.sizeLabel")}
                className={block}
              >
                <Lead title={t("cluster.ready")} text={t("cluster.text")} />
              </ClusterStart>
            </StartCard>
            <StartCard
              title={t("server.title")}
              meta={t("server.meta")}
              action={
                <PlayStartButton
                  templateId={server?.templateId ?? null}
                  label={t("server.create")}
                  className={`${block} font-normal`}
                />
              }
            >
              <span
                aria-hidden="true"
                className="border-line-strong text-18 text-body box-content flex size-[52px] items-center justify-center self-center rounded-full border font-mono"
              >
                &gt;_
              </span>
              <Lead title={t("server.ready")} text={t("server.text")} />
            </StartCard>
            {event ? (
              <StartCard
                title={t("ctf.title")}
                meta={t("ctf.meta")}
                action={
                  <Button asChild variant="outline" className={`${block} font-normal`}>
                    <Link href={routes.ctfEvent(event.slug)}>{t("ctf.enter")}</Link>
                  </Button>
                }
              >
                <div className="border-line-strong rounded-input flex flex-wrap items-center justify-between gap-3 border px-3.5 py-3">
                  <span className="text-14 text-fg min-w-0 font-semibold [overflow-wrap:anywhere]">
                    {event.title}
                  </span>
                  <EventStateBadge state={event.state} />
                </div>
                <EventTimes event={event} />
              </StartCard>
            ) : null}
          </div>
          <PlayTabs active="free" />
        </section>
      </div>
    </>
  );
}

function StartCard({
  title,
  meta,
  action,
  children,
}: {
  title: string;
  meta: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card tone="panel" radius="xl" asChild className="flex min-w-0 flex-[1_1_320px] flex-col">
      <section aria-label={title}>
        <div className="border-line flex items-center justify-between gap-3 border-b px-[18px] py-4">
          <h2 className="font-heading text-18 text-fg m-0 font-bold">{title}</h2>
          <span className="text-12 text-subtle">{meta}</span>
        </div>
        <div className="flex flex-1 flex-col gap-3.5 p-[18px]">{children}</div>
        {action ? <div className="px-[18px] pb-[18px]">{action}</div> : null}
      </section>
    </Card>
  );
}

function Lead({ title, text }: { title: string; text: string }) {
  return (
    <>
      <span className="text-17 text-fg text-center font-semibold">{title}</span>
      <span className="text-13 text-muted text-center">{text}</span>
    </>
  );
}

import { Button, Card, SegmentedControl, SegmentedControlItem, TabLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { getLearner } from "@/lib/learner";
import { playCtf, playgroundLab } from "@/lib/mock/play";
import { learnItemHref, routes } from "@/lib/navigation";

export const playLabHref = learnItemHref(playgroundLab.course, {
  slug: playgroundLab.slug,
  kind: "lab",
});

/**
 * Playgrounds.dc.html above the tab strip: greeting, the three start cards and the
 * "LAB MUHITLARI / SERVERLARIM" strip (routes /play and /play/servers).
 */
export async function PlayHero({ active }: { active: "labs" | "servers" }) {
  const [learner, t] = await Promise.all([getLearner(), getTranslations("play")]);
  const sizes = t.raw("cluster.sizes") as string[];
  const block = "w-full py-[11px] text-14";

  return (
    <>
      <div className="bg-app-hero-success">
        <LearnerHeader />
        <section
          aria-labelledby="play-title"
          className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-6 pb-10"
        >
          <div className="flex flex-col gap-1.5">
            <h1 id="play-title" className="font-heading text-32 text-fg m-0 font-bold">
              {t("welcome", { name: learner.name })}
            </h1>
            <p className="text-16 text-muted m-0">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-[18px]">
            <StartCard
              title={t("cluster.title")}
              meta={t("cluster.meta")}
              action={
                <Button asChild className={block}>
                  <Link href={playLabHref}>{t("cluster.launch")}</Link>
                </Button>
              }
            >
              <SegmentedControl
                variant="accent"
                aria-label={t("cluster.sizeLabel")}
                defaultValue="0"
              >
                {sizes.map((size, i) => (
                  <SegmentedControlItem key={size} value={String(i)}>
                    {size}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              <Lead title={t("cluster.ready")} text={t("cluster.text")} />
            </StartCard>
            <StartCard
              title={t("server.title")}
              meta={t("server.meta")}
              action={
                <Button asChild variant="outline" className={`${block} font-normal`}>
                  <Link href={playLabHref}>{t("server.create")}</Link>
                </Button>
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
            <StartCard
              title={t("ctf.title")}
              meta={t("ctf.meta")}
              action={
                <Button asChild variant="outline" className={`${block} font-normal`}>
                  <Link href={routes.ctf}>{t("ctf.enter")}</Link>
                </Button>
              }
            >
              <div className="border-line-strong rounded-input flex items-center justify-between gap-3 border px-3.5 py-3">
                <span className="text-14 text-fg font-semibold">{playCtf.name}</span>
                <span className="text-12 text-warning font-mono">
                  {t("ctf.left", { time: playCtf.timeLeft })}
                </span>
              </div>
              <dl className="m-0 flex gap-3">
                <div className="flex flex-1 flex-col gap-1">
                  <dt className="text-11 tracking-6 text-subtle">{t("ctf.rank")}</dt>
                  <dd className="font-heading text-18 text-fg m-0 font-semibold">
                    {t("ctf.rankValue", { rank: playCtf.rank })}
                  </dd>
                </div>
                <div className="flex flex-1 flex-col gap-1">
                  <dt className="text-11 tracking-6 text-subtle">{t("ctf.flags")}</dt>
                  <dd className="font-heading text-18 text-fg m-0 font-semibold">
                    {playCtf.flags}
                  </dd>
                </div>
              </dl>
            </StartCard>
          </div>
        </section>
      </div>
      <div className="border-line border-y">
        <nav
          aria-label={t("tabsLabel")}
          className="max-w-page mx-auto box-content flex justify-center gap-10 px-6"
        >
          {/* Drawn as 15px padding + 2px line (49px), not the 52px nav tabs of the cabinet. */}
          <TabLink tone="green" active={active === "labs"} className="min-h-[49px]">
            <Link href={routes.play}>{t("tabs.labs")}</Link>
          </TabLink>
          <TabLink tone="green" active={active === "servers"} className="min-h-[49px]">
            <Link href={routes.playServers}>{t("tabs.servers")}</Link>
          </TabLink>
        </nav>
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
  action: ReactNode;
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
        <div className="px-[18px] pb-[18px]">{action}</div>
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

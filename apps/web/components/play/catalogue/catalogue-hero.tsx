import type { Schemas } from "@kubesec/api-client";
import { CountUp, Stagger } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { PlayTabs } from "../play-tabs";

/**
 * The catalogue's hero (the v2.4 Labs board): "Amaliyot", the learner's numbers from the API (labs
 * passed of all, sessions in progress, KUBE from labs with this month's share, lab minutes left
 * today) and the tab strip at its foot.
 */
export async function CatalogueHero({ catalogue }: { catalogue: Schemas["LabCatalogue"] }) {
  const t = await getTranslations("labsCatalogue");
  const { stats } = catalogue;
  return (
    <div className="bg-app-hero">
      <LearnerHeader />
      <section
        aria-labelledby="catalogue-title"
        className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-[18px]"
      >
        <div className="flex flex-col gap-1.5">
          <h1 id="catalogue-title" className="font-heading text-34 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">{t("subtitle")}</p>
        </div>
        <section aria-label={t("stats.label")}>
          <Stagger
            className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3.5 p-0"
            asChild
          >
            <ul>
              <Stat label={t("stats.passed")} caption={t("stats.passedCaption")} tone="green">
                <CountUp value={stats.passed} /> / {stats.total}
              </Stat>
              <Stat label={t("stats.inProgress")} caption={t("stats.inProgressCaption")}>
                <CountUp value={stats.inProgress} />
              </Stat>
              <Stat
                label={t("stats.points")}
                caption={t("stats.pointsCaption", { n: stats.monthPoints })}
              >
                <CountUp value={stats.points} />
              </Stat>
              <Stat label={t("stats.minutes")} caption={t("stats.minutesCaption")} tone="accent">
                {t("stats.minutesValue", { n: stats.minutesLeftToday })}
              </Stat>
            </ul>
          </Stagger>
        </section>
        <PlayTabs active="labs" />
      </section>
    </div>
  );
}

const TONE = { fg: "text-fg", green: "text-green-light", accent: "text-accent-hover" } as const;

function Stat({
  label,
  caption,
  tone = "fg",
  children,
}: {
  label: string;
  caption: string;
  tone?: keyof typeof TONE;
  children: ReactNode;
}) {
  return (
    <li className="border-line-strong bg-surface/85 rounded-card flex min-w-0 flex-col gap-1 border px-[18px] py-4">
      <span className="text-12 tracking-8 text-subtle font-semibold">{label}</span>
      <span className={`font-heading text-26 font-bold tabular-nums ${TONE[tone]}`}>
        {children}
      </span>
      <span className="text-13 text-muted">{caption}</span>
    </li>
  );
}

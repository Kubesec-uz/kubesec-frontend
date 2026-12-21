import type { Schemas } from "@kubesec/api-client";
import { CountUp, ProgressBar, Stagger } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { ActiveLab } from "./active-lab";

/**
 * The catalogue's hero (the Playgrounds board's green-lit hero): the title, the learner's numbers
 * from the API (labs passed, in progress, KUBE from labs this month, lab minutes left today) and
 * the live session to go back to.
 */
export async function CatalogueHero({ catalogue }: { catalogue: Schemas["LabCatalogue"] }) {
  const t = await getTranslations("labsCatalogue");
  const { stats, active } = catalogue;
  const used = stats.dailyMinutes - stats.minutesLeftToday;
  return (
    <div className="bg-app-hero-success">
      <LearnerHeader />
      <section
        aria-labelledby="catalogue-title"
        className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-6 pb-10"
      >
        <div className="flex flex-col gap-1.5">
          <h1 id="catalogue-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0 max-w-[720px]">{t("subtitle")}</p>
        </div>
        <section aria-label={t("stats.label")}>
          <Stagger className="m-0 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4" asChild>
            <ul>
              <Stat label={t("stats.passed")}>
                <CountUp value={stats.passed} />
                <span className="text-muted text-20 font-semibold"> / {stats.total}</span>
              </Stat>
              <Stat label={t("stats.inProgress")}>
                <CountUp value={stats.inProgress} />
              </Stat>
              <Stat label={t("stats.points")} tone="green">
                <CountUp value={stats.monthPoints} prefix="+" />
              </Stat>
              <Stat
                label={t("stats.minutes")}
                footer={
                  <>
                    <ProgressBar
                      value={stats.dailyMinutes ? (used / stats.dailyMinutes) * 100 : 100}
                      fill={stats.minutesLeftToday > 0 ? "success" : "warning"}
                      size="xs"
                      label={t("stats.minutesOf", { n: stats.dailyMinutes })}
                    />
                    <span className="text-12 text-subtle">
                      {t("stats.minutesOf", { n: stats.dailyMinutes })}
                    </span>
                  </>
                }
              >
                {t("stats.minutesValue", { n: stats.minutesLeftToday })}
              </Stat>
            </ul>
          </Stagger>
        </section>
        {active ? <ActiveLab session={active} /> : null}
      </section>
    </div>
  );
}

function Stat({
  label,
  tone = "fg",
  footer,
  children,
}: {
  label: string;
  tone?: "fg" | "green";
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="border-line-strong bg-overlay-panel rounded-card flex min-w-0 flex-col gap-1.5 border px-5 py-[18px]">
      <span className="text-11 tracking-8 text-subtle">{label}</span>
      <span
        className={`font-heading text-26 font-bold tabular-nums ${tone === "green" ? "text-green-light" : "text-fg"}`}
      >
        {children}
      </span>
      {footer ? <span className="mt-1 flex flex-col gap-1.5">{footer}</span> : null}
    </li>
  );
}

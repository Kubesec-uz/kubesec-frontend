"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { DotList } from "@/components/content";
import { Link } from "@/i18n/navigation";
import { contentLang } from "@/lib/content-lang";
import { clock, secondsLeft, useNow } from "@/lib/lab-session";
import { routes } from "@/lib/routes";

/**
 * The learner's live session above the filters (the v2.4 Labs board's "FAOL SESSIYA"): its lab,
 * its track and how many of its conditions are met, the time left (counted down each second once
 * the environment is ready; the state until then) and "Davom etish →", which opens its screen.
 */
export function ActiveLab({
  session,
  track,
}: {
  session: Schemas["LabSession"];
  /** The lab's track name, when the lab is in the catalogue. */
  track: string | null;
}) {
  const t = useTranslations("labsCatalogue.active");
  const tp = useTranslations("play");
  const seconds = secondsLeft(session, useNow(session.expiresAt !== null));
  const checks = session.tasks.flatMap((task) => task.checks);
  const met = checks.filter((check) => check.status === "passed").length;
  const lang = contentLang(session);
  const details = [
    track,
    checks.length > 0 ? t("checks", { met, total: checks.length }) : null,
  ].filter((part) => part !== null);
  return (
    <section
      aria-labelledby="active-lab-title"
      className="border-line-accent bg-gradient-labs-session rounded-card motion-up flex flex-wrap items-center gap-4 border px-5 py-4"
    >
      <span
        aria-hidden="true"
        className="bg-green-light motion-pulse shadow-live-dot size-2.5 shrink-0 rounded-full"
      />
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-[3px]">
        <span className="text-12 tracking-8 text-accent-hover font-semibold">{t("eyebrow")}</span>
        <h2
          id="active-lab-title"
          lang={lang}
          className="text-16 text-fg m-0 font-semibold break-words"
        >
          {session.title}
        </h2>
        {details.length > 0 ? (
          <p className="text-13 text-muted m-0">
            <DotList items={details} />
          </p>
        ) : null}
      </div>
      {seconds !== null ? (
        // The server's clock and the browser's differ by the time the page took.
        <span className="text-15 text-warning font-mono tabular-nums" suppressHydrationWarning>
          <span aria-hidden="true">⏱ </span>
          {t("left", { time: clock(seconds) })}
        </span>
      ) : (
        <span className="text-14 text-warning">{tp(`states.${session.state}`)}</span>
      )}
      <Button asChild size="sm" className="min-h-11 px-[22px]">
        <Link
          href={routes.playSession(session.id)}
          id="active-lab-continue"
          // "Davom etish" and the lab's title, which keeps its own language.
          aria-labelledby="active-lab-continue active-lab-title"
        >
          {t("continue")} <span aria-hidden="true">→</span>
        </Link>
      </Button>
    </section>
  );
}

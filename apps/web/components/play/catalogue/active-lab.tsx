"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { clock, secondsLeft, useNow } from "@/lib/lab-session";
import { routes } from "@/lib/routes";

/**
 * The learner's live session above the catalogue: its lab, its state, the time left (counted down
 * each second once the environment is ready) and "Davom etish", which opens its screen.
 */
export function ActiveLab({ session }: { session: Schemas["LabSession"] }) {
  const t = useTranslations("labsCatalogue.active");
  const tp = useTranslations("play");
  const seconds = secondsLeft(session, useNow(session.expiresAt !== null));
  return (
    <section
      aria-labelledby="active-lab-title"
      className="border-line-success bg-success-soft rounded-card motion-up flex flex-wrap items-center gap-x-5 gap-y-3 border px-5 py-4"
    >
      <span
        aria-hidden="true"
        className="bg-green-light motion-pulse size-2.5 shrink-0 rounded-full"
      />
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
        <span className="text-11 tracking-8 text-green-light font-semibold">{t("eyebrow")}</span>
        <h2 id="active-lab-title" className="text-16 text-fg m-0 font-bold break-words">
          {session.title}
        </h2>
        <p className="text-13 text-muted m-0">
          {tp(`states.${session.state}`)}
          {seconds !== null ? (
            <>
              {" · "}
              {/* The server's clock and the browser's differ by the time the page took. */}
              <span className="text-fg font-mono tabular-nums" suppressHydrationWarning>
                {t("left", { time: clock(seconds) })}
              </span>
            </>
          ) : null}
        </p>
      </div>
      <Button asChild variant="light" className="min-h-11 px-6">
        <Link
          href={routes.playSession(session.id)}
          aria-label={`${t("continue")}: ${session.title}`}
        >
          {t("continue")}
        </Link>
      </Button>
    </section>
  );
}

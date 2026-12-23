"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

/** How long nudges are collected before the page reads again (a burst of solves is one read). */
const SETTLE_MS = 150;

type Link = "connecting" | "live" | "reconnecting" | "off";

/**
 * Follows the event's stream (step 20 contract 3.7). A nudge carries no data: it says that the
 * scoreboard or the event changed, and the page then reads again from the server
 * (`router.refresh()`), without a reload and without losing what is typed. The first message of
 * the first connection is skipped, because the page was just rendered; after a reconnect the
 * first message does count, as nudges may have been missed meanwhile.
 */
export function CtfLive({ slug }: { slug: string }) {
  const t = useTranslations("ctfEvent.live");
  const router = useRouter();
  const [link, setLink] = useState<Link>("connecting");

  useEffect(() => {
    const source = new EventSource(routes.ctfStream(slug));
    let greeted = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const nudge = () => {
      if (!greeted) {
        greeted = true;
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), SETTLE_MS);
    };
    source.addEventListener("scoreboard", nudge);
    source.addEventListener("event", nudge);
    source.onopen = () => setLink("live");
    // The browser reconnects by itself unless the server refused the stream for good.
    source.onerror = () =>
      setLink(source.readyState === EventSource.CLOSED ? "off" : "reconnecting");
    return () => {
      clearTimeout(timer);
      source.close();
    };
  }, [slug, router]);

  return (
    // The line keeps its height while it is empty, so nothing below moves when the stream opens.
    <p
      role="status"
      data-live={link}
      className="text-13 text-muted m-0 flex min-h-5 items-center gap-2"
    >
      {link === "live" ? (
        <>
          <span aria-hidden="true" className="bg-green-light size-2 rounded-full" />
          {t("on")}
        </>
      ) : link === "reconnecting" ? (
        t("reconnecting")
      ) : null}
    </p>
  );
}

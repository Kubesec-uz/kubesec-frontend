import type { Schemas } from "@kubesec/api-client";
import { Badge, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { PlayEnvNav } from "@/components/play/play-env-nav";
import { PlayHero } from "@/components/play/play-hero";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

type Session = Schemas["LabSession"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("play");
  return { title: t("serversTitle") };
}

const LIVE: Schemas["SessionState"][] = [
  "queued",
  "provisioning",
  "ready",
  "checking",
  "passed",
  "failed",
];
const TONE: Record<Schemas["SessionState"], "blue" | "green" | "warning" | "danger" | "muted"> = {
  queued: "warning",
  provisioning: "blue",
  ready: "green",
  checking: "blue",
  passed: "green",
  failed: "danger",
  expired: "muted",
  stopped: "muted",
  error: "danger",
};
/** Ended sessions shown under the live ones. */
const PAST = 10;

/**
 * /play/servers — "SERVERLARIM": the learner's playground sessions (`GET /me/labs/sessions`),
 * the live ones first, under "Erkin muhitlar". No screen in the design: the Playgrounds hero and
 * strip over a list.
 */
export default async function PlayServersPage() {
  const [all, playgrounds, t] = await Promise.all([
    load((api) => api.GET("/api/v1/me/labs/sessions")),
    load((api) => api.GET("/api/v1/labs/playgrounds")),
    getTranslations("play"),
  ]);
  const mine = all.filter((session) => session.purpose === "playground");
  const live = mine.filter((session) => LIVE.includes(session.state));
  const past = mine.filter((session) => !LIVE.includes(session.state)).slice(0, PAST);
  return (
    <>
      <PlayHero playgrounds={playgrounds} />
      <main className="max-w-page mx-auto box-content flex flex-col gap-[22px] px-6 pt-7 pb-16">
        <PlayEnvNav active="servers" />
        <h2 className="font-heading text-26 text-fg m-0 font-bold">{t("serversTitle")}</h2>
        {mine.length === 0 ? (
          <EmptyResults
            title={t("servers.empty")}
            action={<EmptyLink href={routes.playFree}>{t("allTitle")}</EmptyLink>}
          />
        ) : null}
        {live.length > 0 ? <SessionList title={t("servers.live")} sessions={live} /> : null}
        {past.length > 0 ? <SessionList title={t("servers.past")} sessions={past} /> : null}
      </main>
    </>
  );
}

async function SessionList({ title, sessions }: { title: string; sessions: Session[] }) {
  const t = await getTranslations("play");
  const tl = await getTranslations("lab");
  const f = formatters(await getLocale());
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h3 className="text-12 tracking-8 text-subtle m-0 font-semibold uppercase">{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="border-line-strong bg-surface flex flex-wrap items-center gap-3.5 rounded-lg border p-[18px]"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span lang={contentLang(session)} className="text-16 text-fg font-bold">
                {session.title}
              </span>
              <span className="text-13 text-muted">
                {tl(`kinds.${session.kind}`)}
                {" · "}
                {session.endedAt
                  ? t("servers.endedAt", { date: f.dateTime(session.endedAt) })
                  : session.expiresAt
                    ? t("servers.until", { date: f.dateTime(session.expiresAt) })
                    : null}
              </span>
            </span>
            <Badge tone={TONE[session.state]}>{t(`states.${session.state}`)}</Badge>
            <Button asChild variant="outline" size="sm" className="min-h-11 px-5">
              <Link href={routes.playSession(session.id)}>
                {t("servers.open")}
                <span className="sr-only">
                  : <span lang={contentLang(session)}>{session.title}</span>
                </span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

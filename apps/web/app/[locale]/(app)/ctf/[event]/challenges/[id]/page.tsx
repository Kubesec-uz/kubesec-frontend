import { Badge, Breadcrumb, Card, PageBlocks } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { CtfLive } from "@/components/ctf/ctf-live";
import { FlagForm } from "@/components/ctf/flag-form";
import { HintList } from "@/components/ctf/hint-list";
import { InstanceStart } from "@/components/ctf/instance-start";
import { Link, redirect } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { DIFFICULTY_TONE, fileSize, hasStarted, liveInstance, takesFlags } from "@/lib/ctf";
import { formatters } from "@/lib/format";
import { slugParam, uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ event: string; id: string }>;

/**
 * The event and, for a participant of a started event, the challenge. Anyone else is sent to
 * the event's page, which says what is missing (join, wait for the start).
 */
const getChallenge = cache(async (rawSlug: string, rawId: string) => {
  const slug = slugParam(rawSlug);
  const id = uuidParam(rawId);
  const event = await load((api) =>
    api.GET("/api/v1/ctf/events/{slug}", { params: { path: { slug } } }),
  );
  if (!event.me.joined || !hasStarted(event.state)) {
    return redirect({ href: routes.ctfEvent(slug), locale: await getLocale() });
  }
  const challenge = await load((api) =>
    api.GET("/api/v1/ctf/events/{slug}/challenges/{id}", { params: { path: { slug, id } } }),
  );
  // Whether a hint's time has come is decided here, once per request, not while rendering.
  const now = Date.now();
  const hints = challenge.hints.map((hint) => ({
    ...hint,
    waiting: Boolean(hint.availableAt && Date.parse(hint.availableAt) > now),
  }));
  return { event, challenge, hints };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { event: slug, id } = await params;
  const { event, challenge } = await getChallenge(slug, id);
  return { title: `${challenge.title} · ${event.title}` };
}

/**
 * /ctf/[event]/challenges/[id] — one challenge (step 20, not in the design): its text, files and
 * hints, the environment of an instance challenge, and the flag form. The description is a list
 * of typed nodes that <PageBlocks> draws as React text, never as HTML.
 */
export default async function CtfChallengePage({ params }: { params: Params }) {
  const { event: rawSlug, id: rawId } = await params;
  const [{ event, challenge, hints }, t, tc, f] = await Promise.all([
    getChallenge(rawSlug, rawId),
    getTranslations("ctfEvent"),
    getTranslations("common"),
    getLocale().then(formatters),
  ]);
  const { slug } = event;
  const lang = contentLang(challenge);
  const open = takesFlags(event.state) && !event.me.disqualified;
  const teamNeeded = event.mode === "teams" && !event.me.team;
  const canSolve = open && !challenge.solvedByMe && !teamNeeded;

  return (
    <>
      <div className="bg-app-hero-warning">
        <LearnerHeader />
        <section
          aria-labelledby="ctf-challenge-title"
          className="max-w-page mx-auto box-content flex flex-col gap-4 px-6 pt-6 pb-9"
        >
          <Breadcrumb
            label={tc("breadcrumb")}
            renderLink={(href, children) => (
              <Link href={href} className="hover:text-fg text-inherit">
                {children}
              </Link>
            )}
            items={[
              { label: t("crumb"), href: routes.ctfCompetitions },
              { label: event.title, href: routes.ctfEvent(slug) },
              { label: <span lang={lang}>{challenge.title}</span> },
            ]}
          />
          <h1
            id="ctf-challenge-title"
            lang={lang}
            className="font-heading text-32 text-fg m-0 font-bold [overflow-wrap:anywhere]"
          >
            {challenge.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="muted" variant="soft" size="md">
              {t(`categories.${challenge.category}`)}
            </Badge>
            <Badge tone={DIFFICULTY_TONE[challenge.difficulty]} variant="soft" size="md">
              {t(`difficulty.${challenge.difficulty}`)}
            </Badge>
            <Badge tone="blue" variant="outline" size="md">
              {t(`kind.${challenge.kind}`)}
            </Badge>
            {challenge.solvedByMe ? (
              <Badge tone="green" variant="solid" size="md">
                {t("solved")}
              </Badge>
            ) : null}
          </div>
          <p className="text-14 text-muted m-0 flex flex-wrap gap-x-4 gap-y-1">
            <span className="text-green-light font-mono font-semibold">
              {t("points", { n: challenge.value })}
            </span>
            <span>{t("solves", { n: challenge.solves, count: f.number(challenge.solves) })}</span>
            {challenge.author ? (
              <span>
                {t("author")} <span lang={lang}>{challenge.author}</span>
              </span>
            ) : null}
          </p>
          {challenge.tags.length ? (
            <ul aria-label={t("tags")} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {challenge.tags.map((tag) => (
                <li key={tag}>
                  <Badge tone="muted" variant="outline" size="sm" lang={lang}>
                    {tag}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
          {event.state !== "finished" ? <CtfLive slug={slug} /> : null}
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-wrap items-start gap-7 px-6 pt-8 pb-16">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-8">
          <section aria-labelledby="ctf-text-title" className="flex flex-col gap-3.5">
            <h2 id="ctf-text-title" className="font-heading text-20 text-fg m-0 font-bold">
              {t("task")}
            </h2>
            {challenge.description.length ? (
              <PageBlocks
                blocks={[{ type: "richText", nodes: challenge.description }]}
                labels={{ photo: "" }}
                lang={lang}
                idPrefix="ctf-challenge"
              />
            ) : (
              <p className="text-14 text-muted m-0">{t("noText")}</p>
            )}
          </section>
          {challenge.attachments.length ? (
            <section aria-labelledby="ctf-files-title" className="flex flex-col gap-3.5">
              <h2 id="ctf-files-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("files.title")}
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {challenge.attachments.map((file) => {
                  const size = fileSize(file.sizeBytes);
                  return (
                    <li key={file.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <a
                        href={routes.ctfAttachment(slug, challenge.id, file.id)}
                        download={file.name}
                        className="text-15 text-accent hover:text-accent-hover font-mono break-all underline underline-offset-2"
                      >
                        {file.name}
                      </a>
                      <span className="text-13 text-muted">
                        {t(`files.${size.unit}`, { n: f.number(size.value) })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          {hints.length ? (
            <section aria-labelledby="ctf-hints-title" className="flex flex-col gap-3.5">
              <h2 id="ctf-hints-title" className="font-heading text-20 text-fg m-0 font-bold">
                {t("hints.title")}
              </h2>
              <HintList
                slug={slug}
                challenge={challenge.id}
                hints={hints}
                canUnlock={canSolve}
                lang={lang}
              />
            </section>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          {challenge.kind === "instance" ? (
            <Card tone="panel" radius="xl" asChild className="flex flex-col gap-3.5 p-5">
              <section aria-labelledby="ctf-instance-title">
                <h2 id="ctf-instance-title" className="font-heading text-18 text-fg m-0 font-bold">
                  {t("instance.title")}
                </h2>
                <InstanceStart
                  slug={slug}
                  challenge={challenge.id}
                  sessionId={liveInstance(challenge.instance)}
                  canStart={canSolve}
                />
              </section>
            </Card>
          ) : null}
          <Card tone="panel" radius="xl" asChild className="flex flex-col gap-3.5 p-5">
            <section aria-labelledby="ctf-flag-title">
              <h2 id="ctf-flag-title" className="font-heading text-18 text-fg m-0 font-bold">
                {t("flag.title")}
              </h2>
              {challenge.solvedByMe || canSolve ? (
                <FlagForm slug={slug} challenge={challenge.id} solved={challenge.solvedByMe} />
              ) : event.me.disqualified ? (
                <p className="text-14 text-danger m-0">{t("disqualified")}</p>
              ) : !takesFlags(event.state) ? (
                <p className="text-14 text-muted m-0">{t("flag.closed")}</p>
              ) : (
                <p className="text-14 text-warning m-0">{t("teamFirst")}</p>
              )}
            </section>
          </Card>
        </div>
      </main>
    </>
  );
}

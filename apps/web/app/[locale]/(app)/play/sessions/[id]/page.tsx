import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { LabWorkspace } from "@/components/labs/lab-workspace";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { isSlug, isUuid, uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ id: string }>;
type Search = Promise<{ event?: string; challenge?: string }>;

const getSession = cache(async (id: string) =>
  load((api) => api.GET("/api/v1/labs/sessions/{id}", { params: { path: { id: uuidParam(id) } } })),
);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const session = await getSession((await params).id);
  return { title: session.title };
}

/**
 * A playground's or a catalogue lab's session (and any session of the caller): the lab's screen
 * without a lesson.
 * Another user's session is 404, as the API answers.
 */
export default async function PlaySessionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [session, user, t, tp, tc, te, from] = await Promise.all([
    getSession((await params).id),
    getSessionUser(),
    getTranslations("lab"),
    getTranslations("play"),
    getTranslations("labsCatalogue"),
    getTranslations("ctfEvent"),
    searchParams,
  ]);
  // A playground goes back to "Serverlarim"; a CTF challenge's environment to its challenge
  // (the address says which, step 20), else to the competitions; a catalogue lab (or a
  // lesson's, opened from the catalogue's banner) to the catalogue.
  const challenge =
    from.event && from.challenge && isSlug(from.event) && isUuid(from.challenge)
      ? routes.ctfChallenge(from.event, from.challenge)
      : null;
  const back =
    session.purpose === "playground"
      ? { href: routes.playServers, label: tp("serversTitle") }
      : session.purpose === "ctf"
        ? challenge
          ? { href: challenge, label: te("instance.back") }
          : { href: routes.ctfCompetitions, label: te("crumb") }
        : { href: routes.play, label: tc("title") };
  const lang = contentLang(session);
  return (
    <LabWorkspace
      key={session.id}
      lab={{
        templateId: session.templateId,
        lessonId: session.lessonId ?? null,
        name: session.templateId,
        title: session.title,
        description: session.description,
        kind: session.kind,
        ttlMinutes: 0,
        tasks: session.tasks,
        maxPoints: session.maxPoints,
        passPoints: session.passPoints,
        hints: session.hints,
        passed: false,
        lang,
      }}
      initial={session}
      crumbs={[
        session.purpose === "ctf" ? back : { label: t("practice"), href: routes.play },
        { label: <span lang={lang}>{session.title}</span> },
      ]}
      back={back}
      email={user?.email}
    />
  );
}

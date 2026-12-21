import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { LabWorkspace } from "@/components/labs/lab-workspace";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ id: string }>;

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
export default async function PlaySessionPage({ params }: { params: Params }) {
  const [session, user, t, tp, tc] = await Promise.all([
    getSession((await params).id),
    getSessionUser(),
    getTranslations("lab"),
    getTranslations("play"),
    getTranslations("labsCatalogue"),
  ]);
  // A playground goes back to "Serverlarim"; a catalogue lab (or a lesson's, opened from the
  // catalogue's banner) to the catalogue.
  const back =
    session.purpose === "playground"
      ? { href: routes.playServers, label: tp("serversTitle") }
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
        { label: t("practice"), href: routes.play },
        { label: <span lang={lang}>{session.title}</span> },
      ]}
      back={back}
      email={user?.email}
    />
  );
}

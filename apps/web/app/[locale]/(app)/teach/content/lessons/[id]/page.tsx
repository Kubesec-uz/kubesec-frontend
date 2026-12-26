import type { Schemas } from "@kubesec/api-client";
import type { Reference } from "@kubesec/content-editor";
import { Badge } from "@kubesec/ui";
import type { Locale } from "@kubesec/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { LessonEditor } from "@/components/teach/lesson-editor";
import { LessonMetaForm } from "@/components/teach/lesson-meta-form";
import {
  LanguageTabs,
  MetaSummary,
  SubmittedText,
  TextStatus,
  ViewedRevision,
} from "@/components/teach/lesson-parts";
import { Panel } from "@/components/teach/panel";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { VisualEmbed } from "@/components/visual/visual-embed";
import { Link } from "@/i18n/navigation";
import { load, loadOptional } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { isUuid, uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";
import { draftState, editedLocale, lessonTitle, type TextState } from "@/lib/teach";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string; revision?: string }>;
};

/** The lesson's text in one language; asked for once per request (metadata and page). */
const loadText = cache((id: string, locale: Locale) =>
  load((api) =>
    api.GET("/api/v1/teach/content/lessons/{id}/{locale}", { params: { path: { id, locale } } }),
  ),
);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, { lang }, t] = await Promise.all([
    params,
    searchParams,
    getTranslations("teach.content"),
  ]);
  // Not a teacher: the page says so, and the API would answer 403 here.
  if (!(await teacherSession())) return { title: t("title") };
  const text = await loadText(uuidParam(id), editedLocale(lang));
  return { title: text.working?.title ?? text.published?.title ?? t("untitled") };
}

/**
 * /teach/content/lessons/[id]?lang=: a lesson's text in one language, for a teacher of its
 * course (anyone else: the API's 404, the not-found page). The same block editor as the admin
 * panel's (`@kubesec/content-editor`), with "Submit for review" where the administrator has
 * "Publish". Not designed: the frame of the admin lesson editor (main column, side column,
 * bottom bar) inside the teacher's area.
 */
export default async function TeachLessonPage({ params, searchParams }: Props) {
  if (!(await teacherSession())) return <TeachersOnly />;
  const [{ id: rawId }, query] = await Promise.all([params, searchParams]);
  const id = uuidParam(rawId);
  const locale = editedLocale(query.lang);
  const [summary, text, content, visuals, catalogue, viewed, t, tt, pageLocale] = await Promise.all(
    [
      load((api) => api.GET("/api/v1/teach/content/lessons/{id}", { params: { path: { id } } })),
      loadText(id, locale),
      load((api) => api.GET("/api/v1/teach/content")),
      loadOptional((api) => api.GET("/api/v1/teach/visual-lessons")),
      loadOptional((api) => api.GET("/api/v1/labs/catalogue")),
      query.revision && isUuid(query.revision)
        ? loadOptional((api) =>
            api.GET("/api/v1/teach/content/lessons/{id}/{locale}/revisions/{rev}", {
              params: { path: { id, locale, rev: query.revision ?? "" } },
            }),
          )
        : null,
      getTranslations("teach.editor"),
      getTranslations("teach"),
      getLocale(),
    ],
  );
  const f = formatters(pageLocale);
  const working = text.working ?? null;
  const published = text.published ?? null;
  const submitted = working?.state === "submitted";
  const state: TextState = working ? draftState(working) : published ? "published" : "missing";
  const course = content.courses.find((item) => item.id === summary.courseId);
  const others = (course?.modules ?? [])
    .flatMap((part) => part.lessons)
    .filter((lesson) => lesson.id !== id);
  const named = (lesson: (typeof others)[number]): Reference => ({
    id: lesson.id,
    title: lessonTitle(lesson, pageLocale as Locale).title,
  });
  const labs: Reference[] = (catalogue?.tracks ?? []).flatMap((track) =>
    track.labs.map((lab) => ({ id: lab.templateId, title: lab.title, lang: CONTENT_LANG })),
  );
  // The visual lessons of the stored text, drawn here by the reader's renderer: the form's
  // preview is a Client Component and cannot ask the API for them.
  type Block = Schemas["PageBlock"];
  const visualBlocks = (blocks: Block[]): Extract<Block, { type: "visual" }>[] =>
    blocks.flatMap((block) =>
      block.type === "visual"
        ? [block]
        : block.type === "tabs"
          ? block.tabs.flatMap((tab) => visualBlocks(tab.blocks))
          : [],
    );
  const visualViews = Object.fromEntries(
    visualBlocks((working ?? published)?.blocks ?? []).map((block) => [
      block.visualId,
      <VisualEmbed key={block.visualId} block={block} />,
    ]),
  );
  const self = routes.teachLesson(id, locale);
  const withRevision = (revision: string) =>
    `${self}${self.includes("?") ? "&" : "?"}revision=${revision}#revision`;
  // A teacher changes the shared details only while the Uzbek text is not published (D-242).
  const metaOpen = summary.locales.uz.publishedNumber == null;

  return (
    <TeachShell
      active="content"
      title={
        <span lang={locale}>
          {working?.title ?? published?.title ?? (
            <span lang={pageLocale}>{tt("content.untitled")}</span>
          )}
        </span>
      }
      subtitle={
        <>
          <Link href={routes.teachContent} className="hover:text-fg touch-target">
            {t("back")}
          </Link>
          {course ? (
            <>
              {" · "}
              <span lang={CONTENT_LANG}>{course.title}</span>
            </>
          ) : null}
        </>
      }
      actions={<Badge tone="muted">{tt(`kind.${summary.kind}`)}</Badge>}
    >
      <LanguageTabs
        current={locale}
        states={summary.locales}
        href={(language) => routes.teachLesson(id, language)}
      />
      {/* The admin editor's frame: the main column and a side column that wraps under it. */}
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-5">
          {submitted && working ? (
            <SubmittedText working={working} locale={locale} />
          ) : (
            <LessonEditor
              // Another lesson or language is another form. Not the stored copy's state: the
              // form follows its own saves, and must keep what it just said about them.
              key={`${id}:${locale}`}
              id={id}
              locale={locale}
              working={working}
              published={published}
              revisions={text.revisions.map((revision) => ({
                id: revision.id,
                number: revision.number,
                state: revision.state,
                publishedAt: f.dateTime(revision.publishedAt),
              }))}
              viewedId={viewed?.id ?? null}
              hrefs={{ self, revision: withRevision("{id}") }}
              references={{
                quizzes: others.filter((lesson) => lesson.kind === "quiz").map(named),
                labs,
                visuals: (visuals ?? []).map((visual) => ({
                  id: visual.id,
                  title: visual.title ?? visual.slug,
                  lang: CONTENT_LANG,
                })),
              }}
              visualViews={visualViews}
              // Under a video, a lab, a quiz or a visual lesson the text is an addition.
              blocksOptional={summary.kind !== "text"}
            />
          )}
          {viewed ? <ViewedRevision revision={viewed} locale={locale} closeHref={self} /> : null}
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 lg:max-w-[380px]">
          <TextStatus state={state} working={working} published={published} />
          <Panel id="lesson-meta" title={t("meta.title")}>
            {metaOpen ? (
              <>
                <p className="text-14 text-muted m-0">{t("meta.text")}</p>
                <LessonMetaForm
                  key={id}
                  lesson={id}
                  meta={summary}
                  lessons={others.map(named)}
                  labs={labs}
                />
              </>
            ) : (
              <MetaSummary meta={summary} lessons={others.map(named)} labs={labs} />
            )}
          </Panel>
        </div>
      </div>
    </TeachShell>
  );
}

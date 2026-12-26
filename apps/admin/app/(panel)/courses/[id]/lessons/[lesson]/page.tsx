import { READING_TYPES, type Reference } from "@kubesec/content-editor";
import { AdminPageHeader, Badge, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { contentLang } from "@/components/content";
import { ContentEditor } from "@/components/content/editor/content-editor";
import { LessonMetaForm } from "@/components/content/editor/lesson-meta-form";
import {
  ContentStatus,
  LanguageTabs,
  loadNames,
  ReviewCompare,
  ViewedRevision,
} from "@/components/content/editor/parts";
import { LessonForm } from "@/components/courses/lesson-form";
import { Panel } from "@/components/panel";
import { load, loadCourse, loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { editedLocale, placeOf, stateOf } from "@/lib/content";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { isUuid, uuidParam } from "@/lib/params";
import { lessonKindTone } from "@/lib/tones";
import { loadVisualReferences } from "@/lib/visual-references";

type Props = {
  params: Promise<{ id: string; lesson: string }>;
  searchParams: Promise<{ lang?: string; revision?: string; review?: string }>;
};

/** The lesson's text in one language; asked for once per request (metadata and page). */
const loadText = cache((lesson: string, locale: Locale) =>
  load((api) =>
    api.GET("/api/v1/admin/content/{kind}/{id}/{locale}", {
      params: { path: { kind: "lessons", id: uuidParam(lesson), locale } },
    }),
  ),
);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id, lesson }, { lang }] = await Promise.all([params, searchParams]);
  const course = await loadCourse(id);
  const item = course.modules.flatMap((module) => module.lessons).find((one) => one.id === lesson);
  if (!item) return {};
  const text = await loadText(lesson, editedLocale(lang));
  return { title: text.working?.title ?? text.published?.title ?? item.title };
}

/**
 * AdminLessonEditor.dc.html — /courses/[id]/lessons/[lesson]?lang=. The board is one language of
 * Markdown; its frame is kept (main column, 320 px side column, bottom bar) and the block editor
 * stands where its textarea is. Not on the board: the language tabs, the blocks, the history, the
 * review of a submitted text (`?review=1`), import and export.
 */
export default async function LessonEditorPage({ params, searchParams }: Props) {
  const [{ id, lesson: lessonId }, query] = await Promise.all([params, searchParams]);
  const course = await loadCourse(id);
  const lessons = course.modules.flatMap((module) => module.lessons);
  const place = placeOf(course.modules, lessonId);
  if (!place) notFound();
  const locale = editedLocale(query.lang);
  const byId = { params: { path: { id: lessonId } } };
  const [lesson, summary, text, templates, lectures, viewed, t, te, adminLocale] =
    await Promise.all([
      load((api) => api.GET("/api/v1/admin/lessons/{id}", byId)),
      load((api) => api.GET("/api/v1/admin/content/lessons/{id}", byId)),
      loadText(lessonId, locale),
      loadOptional((api) => api.GET("/api/v1/admin/labs/templates")),
      loadOptional((api) => api.GET("/api/v1/admin/live")),
      query.revision && isUuid(query.revision)
        ? loadOptional((api) =>
            api.GET("/api/v1/admin/content/{kind}/{id}/{locale}/revisions/{rev}", {
              params: {
                path: { kind: "lessons", id: lessonId, locale, rev: query.revision ?? "" },
              },
            }),
          )
        : null,
      getTranslations("contentEditor"),
      getTranslations("courseEditor"),
      getLocale(),
    ]);
  const f = formatsFor(adminLocale);
  const visuals = await loadVisualReferences();
  const working = text.working ?? null;
  const published = text.published ?? null;
  const names = await loadNames([
    working?.updatedBy,
    working?.createdBy,
    working?.submittedBy,
    published?.publishedBy,
    ...text.revisions.map((revision) => revision.publishedBy),
  ]);
  const kind = lesson.content.kind;
  const labs: Reference[] = (templates ?? []).map((template) => ({
    id: template.id,
    title: `${template.title} (${template.id})`,
  }));
  const recordings: Reference[] = (lectures ?? [])
    .filter((lecture) => lecture.recordingUrl)
    .map((lecture) => ({
      id: lecture.id,
      title: `${lecture.title} · ${f.date(lecture.startsAt)}`,
    }));
  const reviewing = working?.state === "submitted" && query.review === "1";

  return (
    <>
      <AdminPageHeader
        title={<span lang={locale}>{working?.title ?? published?.title ?? lesson.title}</span>}
        subtitle={
          <Link href={routes.course(course.id)} className="text-muted hover:text-fg">
            ← <span lang={contentLang(course)}>{course.title}</span>
          </Link>
        }
        actions={
          <>
            <Badge tone={lessonKindTone[kind]}>{te(`kind.${kind}`)}</Badge>
            <Button asChild {...outlineButton}>
              <Link href={routes.review}>{t("toReview")}</Link>
            </Button>
          </>
        }
      />
      <LanguageTabs
        current={locale}
        states={summary.locales}
        href={(language) => routes.lesson(course.id, lessonId, language)}
      />
      {reviewing && working ? (
        <ReviewCompare working={working} published={published} locale={locale} names={names} />
      ) : null}
      <ContentEditor
        // Another lesson or language is another form.
        key={`${lessonId}:${locale}`}
        kind="lessons"
        id={lessonId}
        locale={locale}
        working={working}
        published={published}
        revisions={text.revisions.map((revision) => ({
          id: revision.id,
          number: revision.number,
          state: revision.state,
          publishedAt: f.dateTime(revision.publishedAt),
          publishedBy: revision.publishedBy ? (names.get(revision.publishedBy) ?? null) : null,
        }))}
        viewedId={viewed?.id ?? null}
        hrefs={{
          self: routes.lesson(course.id, lessonId, locale),
          revision: routes.lessonRevision(course.id, lessonId, locale, "{id}"),
          export: routes.contentExport("lessons", lessonId, locale),
        }}
        types={READING_TYPES}
        references={{
          quizzes: lessons
            .filter((item) => item.kind === "quiz" && item.id !== lessonId)
            .map((item) => ({ id: item.id, title: item.title })),
          labs,
          lectures: recordings,
          visuals,
        }}
        // Under a video, a lab or a quiz the text is an addition.
        blocksOptional={kind !== "text"}
        aside={
          <>
            <ContentStatus
              state={stateOf(text)}
              working={working}
              published={published}
              names={names}
            />
            <Panel id="lesson-meta" title={t("meta.title")}>
              <p className="text-14 text-muted m-0">{t("meta.text")}</p>
              <LessonMetaForm
                key={lessonId}
                lesson={lessonId}
                course={course.id}
                modules={course.modules}
                meta={summary}
                place={place}
                lessons={lessons
                  .filter((item) => item.id !== lessonId)
                  .map((item) => ({ id: item.id, title: item.title }))}
                labs={labs}
              />
            </Panel>
          </>
        }
      >
        <Panel id="lesson" title={t("kindForm.title")}>
          <p className="text-14 text-muted m-0">{t("kindForm.text")}</p>
          <LessonForm key={lesson.id} lesson={lesson} slugFixed={!!course.publishedAt} />
        </Panel>
      </ContentEditor>
      {viewed ? (
        <ViewedRevision
          revision={viewed}
          locale={locale}
          closeHref={routes.lesson(course.id, lessonId, locale)}
        />
      ) : null}
    </>
  );
}

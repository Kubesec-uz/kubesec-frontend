import type { Schemas } from "@kubesec/api-client";
import { Badge, badgeVariants, Button, Card, cn } from "@kubesec/ui";
import { localeNames, locales, type Locale } from "@kubesec/i18n";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { VisualLessons } from "@/components/teach/visual-lessons";
import { Link } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";
import { draftState, lessonTitle, stateTone } from "@/lib/teach";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("teach.content");
  return { title: t("title") };
}

const heading = "font-heading text-20 text-fg m-0 font-bold";

/**
 * /teach/content: the teacher's texts (step 21; no design board). My drafts with their review
 * state, the courses I teach with every lesson's state in each language, and my visual lessons.
 */
export default async function TeachContentPage() {
  if (!(await teacherSession())) return <TeachersOnly />;
  const [t, tt, locale, content, visuals] = await Promise.all([
    getTranslations("teach.content"),
    getTranslations("teach"),
    getLocale(),
    load((api) => api.GET("/api/v1/teach/content")),
    load((api) => api.GET("/api/v1/teach/visual-lessons")),
  ]);
  const f = formatters(locale);
  const page = locale as Locale;

  return (
    <TeachShell active="content" title={t("title")} subtitle={t("subtitle")}>
      <section aria-labelledby="content-drafts" className="flex min-w-0 flex-col gap-3.5">
        <h2 id="content-drafts" className={heading}>
          {t("drafts")}
        </h2>
        {content.drafts.length === 0 ? (
          <p className="text-14 text-muted m-0">{t("noDrafts")}</p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-4 p-0">
            {content.drafts.map((draft) => {
              const state = draftState(draft);
              return (
                <Card
                  key={`${draft.lessonId}:${draft.locale}`}
                  asChild
                  tone="surface"
                  className="flex flex-col gap-2 p-4"
                >
                  <li data-testid="content-draft">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone={stateTone[state]} size="sm">
                        {tt(`state.${state}`)}
                      </Badge>
                      <span lang={draft.locale} className="text-12 text-subtle">
                        {localeNames[draft.locale]}
                      </span>
                    </span>
                    <Link
                      href={routes.teachLesson(draft.lessonId, draft.locale)}
                      lang={draft.locale}
                      className="text-16 text-fg hover:text-accent-hover touch-target font-semibold wrap-anywhere underline underline-offset-2"
                    >
                      {draft.title}
                    </Link>
                    <span className="text-12 text-subtle">
                      {t("updated", { date: f.dateTime(draft.updatedAt) })}
                    </span>
                    {draft.reviewNote ? (
                      <p className="border-line-warning bg-warning-soft text-14 text-body m-0 flex flex-col gap-0.5 rounded-lg border p-2.5 wrap-anywhere">
                        <span className="text-12 text-warning">{t("note")}</span>
                        <span lang={CONTENT_LANG}>{draft.reviewNote}</span>
                      </p>
                    ) : null}
                  </li>
                </Card>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="content-courses" className="flex min-w-0 flex-col gap-4">
        <h2 id="content-courses" className={heading}>
          {t("courses")}
        </h2>
        {content.courses.length === 0 ? (
          <p className="text-14 text-muted m-0">{t("noCourses")}</p>
        ) : (
          content.courses.map((course) => (
            <Course key={course.id} course={course} page={page} t={t} tt={tt} />
          ))
        )}
      </section>

      <VisualLessons visuals={visuals} />
    </TeachShell>
  );
}

function Course({
  course,
  page,
  t,
  tt,
}: {
  course: Schemas["TeacherCourse"];
  page: Locale;
  t: Awaited<ReturnType<typeof getTranslations<"teach.content">>>;
  tt: Awaited<ReturnType<typeof getTranslations<"teach">>>;
}) {
  return (
    <Card asChild tone="surface" className="flex min-w-0 flex-col gap-4 p-5">
      <article aria-labelledby={`course-${course.id}`} data-testid="content-course">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3
            id={`course-${course.id}`}
            lang={CONTENT_LANG}
            className="font-heading text-18 text-fg m-0 font-bold wrap-anywhere"
          >
            {course.title}
          </h3>
          <Button asChild variant="outline" size="sm">
            <Link
              href={routes.teachNewLesson(course.id)}
              aria-label={t("newLessonIn", { title: course.title })}
            >
              {t("newLesson")}
            </Link>
          </Button>
        </div>
        {course.modules.map((part) => (
          <div key={part.id} className="flex min-w-0 flex-col gap-2">
            <h4 lang={CONTENT_LANG} className="text-14 text-muted m-0 font-semibold">
              {part.title}
            </h4>
            <ul className="m-0 flex list-none flex-col p-0">
              {part.lessons.map((lesson) => {
                const { title, lang } = lessonTitle(lesson, page);
                return (
                  <li
                    key={lesson.id}
                    data-testid="content-lesson"
                    className="border-line flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t py-2.5"
                  >
                    <span className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                      <span lang={lang} className="text-15 text-fg wrap-anywhere">
                        {title}
                      </span>
                      <span className="text-12 text-subtle">{tt(`kind.${lesson.kind}`)}</span>
                    </span>
                    <span className="flex flex-wrap gap-2">
                      {locales.map((language) => {
                        const state = lesson.locales[language];
                        // A returned or submitted copy next to a published text: say the copy's.
                        const shown = state.submitted ? "submitted" : state.state;
                        return (
                          <Link
                            key={language}
                            href={routes.teachLesson(lesson.id, language)}
                            className={cn(
                              badgeVariants({ tone: "muted" }),
                              "hover:text-fg min-h-11 gap-1.5 px-3",
                            )}
                          >
                            <span>{language.toUpperCase()}</span>
                            <Badge tone={stateTone[shown]} size="sm">
                              {tt(`state.${shown}`)}
                            </Badge>
                            {/* The visible words first, so that a voice command finds the link. */}
                            <span className="sr-only">
                              {t.rich("edit", {
                                language: localeNames[language],
                                title,
                                content: (chunks) => <span lang={language}>{chunks}</span>,
                              })}
                            </span>
                          </Link>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </article>
    </Card>
  );
}

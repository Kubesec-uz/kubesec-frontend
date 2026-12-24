import { Avatar, Button, cn, FocusHeader, FocusTitle } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { cache } from "react";
import { inLang } from "@/components/content";
import { Comments, commentsCursor, type CommentsSearch } from "@/components/comments";
import { CompleteLesson } from "@/components/learn/complete-lesson";
import { CourseComplete } from "@/components/learn/course-complete";
import { NEXT_LESSON_ID } from "@/components/learn/ids";
import { LessonSidebar } from "@/components/learn/lesson-sidebar";
import { LessonBlocks, LessonText } from "@/components/learn/lesson-text";
import { LessonVideo } from "@/components/learn/lesson-video";
import { QuizLesson } from "@/components/learn/quiz-lesson";
import { LessonVisual } from "@/components/visual/lesson-visual";
import { completeLesson } from "@/lib/actions/learning";
import { getLearner } from "@/lib/learner";
import { load, loadOptional } from "@/lib/api";
import { contentLang, readingMeasure } from "@/lib/content-lang";
import { slugParam } from "@/lib/params";
import { getLearnCourse } from "@/lib/course";
import { examHref, learnItemHref, routes } from "@/lib/routes";

type Params = Promise<{ course: string; lesson: string }>;

const getLesson = cache(async (slug: string, lesson: string) => {
  // First the course: a learner who is not enrolled is sent to its page.
  const course = await getLearnCourse(slug);
  const lessonSlug = slugParam(lesson);
  const view = await load((api) =>
    api.GET("/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}", {
      params: { path: { slug: course.slug, lesson_slug: lessonSlug } },
    }),
  );
  return { course, view };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course, lesson } = await params;
  return { title: (await getLesson(course, lesson)).view.lesson.title };
}

/**
 * Lesson.dc.html — /learn/[course]/[lesson]: video lessons as designed (the poster shows the
 * module title), text and quiz lessons in the same frame. A text lesson is the reading layout of
 * step 21 (`LessonText`); a video or quiz lesson shows its optional text under the player or the
 * questions. Labs have their own screen.
 * Below 961px the sidebar wraps under the player, so the video comes first (agreed).
 * The lesson's comments follow the previous/next links, where the Docs board puts its comments
 * (backend D-117: teachers of the lesson's classes may hide them).
 */
export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: CommentsSearch;
}) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const { course, view } = await getLesson(courseSlug, lessonSlug);
  const { lesson: item, module, previous, next } = view;
  if (item.kind === "lab") {
    redirect({ href: learnItemHref(course.slug, item), locale: await getLocale() });
  }
  const [learner, exam, quiz, t, tc, cursor] = await Promise.all([
    getLearner(),
    loadOptional((api) =>
      api.GET("/api/v1/courses/{slug}/exam", { params: { path: { slug: course.slug } } }),
    ),
    item.kind === "quiz"
      ? load((api) => api.GET("/api/v1/lessons/{id}/quiz", { params: { path: { id: item.id } } }))
      : null,
    getTranslations("lesson"),
    getTranslations("common"),
    commentsCursor(searchParams),
  ]);
  const lang = contentLang(course);

  const complete = (
    <div data-print="hide">
      <CompleteLesson
        key={item.id}
        action={completeLesson.bind(null, course.slug, item.id)}
        done={item.done}
      />
    </div>
  );
  const neighbours = (
    <div data-print="hide" className="flex flex-wrap justify-between gap-3">
      {previous ? (
        <Button asChild variant="outline" size="sm" className="px-[19px]">
          <Link href={learnItemHref(course.slug, previous)}>{t("previous")}</Link>
        </Button>
      ) : (
        <span />
      )}
      {next ? (
        <Button asChild size="sm" className="max-w-full whitespace-normal">
          <Link id={NEXT_LESSON_ID} href={learnItemHref(course.slug, next)}>
            {t.rich("next", { name: next.short ?? next.title, content: inLang(lang) })}
          </Link>
        </Button>
      ) : null}
    </div>
  );
  const comments = (
    <section
      aria-labelledby="comments"
      data-print="hide"
      className="flex w-full flex-col gap-3.5 pt-3"
    >
      <Comments
        target={`lesson:${item.id}`}
        path={learnItemHref(course.slug, item)}
        placeholder={t("commentPlaceholder")}
        tone="card"
        cursor={cursor}
      />
    </section>
  );

  return (
    <div className="flex min-h-screen flex-wrap">
      <LessonSidebar course={course} current={item.slug} hasExam={exam !== null} />
      <main className="flex min-w-0 flex-[999_1_640px] flex-col max-[961px]:order-first">
        <FocusHeader
          start={
            <FocusTitle
              href={routes.learn}
              linkLabel={tc("cabinet")}
              title={<span lang={lang}>{item.title}</span>}
            />
          }
          end={
            <div className="flex items-center gap-[18px]">
              <Link
                href={`${routes.about}#contact`}
                className="text-12 tracking-5 text-body hover:text-fg font-semibold underline"
              >
                {t("report")}
              </Link>
              <Link href={routes.profile} aria-label={`${tc("profile")} ${learner.initials}`}>
                <Avatar initials={learner.initials} size={34} />
              </Link>
            </div>
          }
        />
        <div className="flex flex-col gap-[22px] p-6">
          {item.kind === "text" ? (
            <LessonText view={view} courseSlug={course.slug}>
              {complete}
              {neighbours}
              {comments}
            </LessonText>
          ) : (
            <>
              {item.kind === "video" ? (
                <LessonVideo
                  // The development stream stands in until the media service gives `playback`.
                  src={view.playback ?? process.env.NEXT_PUBLIC_LESSON_HLS_URL}
                  courseSlug={course.slug}
                  lessonId={item.id}
                  done={item.done}
                  title={module.title}
                  lang={lang}
                  durationSeconds={item.durationSeconds ?? 0}
                  positionSeconds={view.positionSeconds}
                />
              ) : null}
              {quiz ? <QuizLesson key={item.id} courseSlug={course.slug} quiz={quiz} /> : null}
              {/* A visual lesson (step 21): the player reports the lesson complete on its last
                  step, so it has no "I finished the lesson" button. */}
              {item.kind === "visual" ? (
                <LessonVisual
                  key={item.id}
                  courseSlug={course.slug}
                  lessonSlug={item.slug}
                  complete={completeLesson.bind(null, course.slug, item.id)}
                  done={item.done}
                />
              ) : null}
              {/* The optional text of a video or quiz lesson, under the player or the questions. */}
              {view.content.length > 0 ? (
                <article
                  data-reading-page=""
                  className={cn(
                    "text-16 text-body mx-auto flex w-full flex-col gap-5 leading-[1.75]",
                    readingMeasure(contentLang(view)),
                  )}
                >
                  <LessonBlocks view={view} courseSlug={course.slug} />
                </article>
              ) : null}
              {item.kind === "quiz" || item.kind === "visual" ? null : complete}
              {neighbours}
              <div className="mx-auto flex w-full max-w-[760px] flex-col">{comments}</div>
            </>
          )}
        </div>
      </main>
      <CourseComplete
        course={course}
        done={course.progress === 100}
        examHref={exam ? examHref(course.slug) : null}
      />
    </div>
  );
}

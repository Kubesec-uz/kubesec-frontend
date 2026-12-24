import type { ActionResult } from "@kubesec/api-client/result";
import { getLocale, getTranslations } from "next-intl/server";
import { load } from "@/lib/api";
import { VisualLessonView, VisualMeta } from "./visual-lesson-view";

/**
 * The content of a course lesson of kind `visual` (/learn/[course]/[lesson]): the visual lesson
 * read under the lesson's own access rule (backend D-253), with its title, summary and the
 * player. The last step reports the lesson complete through `complete`; there is no "I finished
 * the lesson" button.
 */
export async function LessonVisual({
  courseSlug,
  lessonSlug,
  complete,
  done,
}: {
  courseSlug: string;
  lessonSlug: string;
  complete: () => Promise<ActionResult>;
  done: boolean;
}) {
  const [lesson, t, locale] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}/visual", {
        params: { path: { slug: courseSlug, lesson_slug: lessonSlug } },
      }),
    ),
    getTranslations("visual"),
    getLocale(),
  ]);
  const lang = lesson.locale === locale ? undefined : lesson.locale;
  return (
    <article className="mx-auto flex w-full max-w-[1320px] min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-2.5">
        <p className="text-12 tracking-8 text-accent m-0 font-semibold uppercase">{t("eyebrow")}</p>
        <h2
          lang={lang}
          className="font-heading text-32 text-fg m-0 leading-[1.2] font-bold wrap-anywhere"
        >
          {lesson.title}
        </h2>
        <p lang={lang} className="text-16 text-muted m-0 max-w-[760px] leading-[1.6]">
          {lesson.summary}
        </p>
        <VisualMeta lesson={lesson} />
      </header>
      <VisualLessonView lesson={lesson} complete={complete} done={done} headingLevel={3} />
    </article>
  );
}

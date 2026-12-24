import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { PageGlow } from "@/components/page-glow";
import { VisualLessonView, VisualMeta } from "@/components/visual/visual-lesson-view";
import { load } from "@/lib/api";
import { slugParam } from "@/lib/params";

type Params = { params: Promise<{ slug: string }> };

/**
 * The public route answers only for a published visual lesson that a public text shows (a docs
 * page, a lesson of a free course; backend D-254); every other one is the not-found page here.
 */
const getVisual = cache((raw: string) => {
  const slug = slugParam(raw);
  return load((api) => api.GET("/api/v1/visual-lessons/{slug}", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lesson = await getVisual((await params).slug);
  return { title: lesson.title, description: lesson.summary };
}

/**
 * VisualLesson.dc.html without the course sidebar — /visual/[slug]: a visual lesson on its own
 * page, for readers without an account. The same lesson inside a course is /learn/…/[lesson].
 */
export default async function VisualLessonPage({ params }: Params) {
  const [lesson, t, locale] = await Promise.all([
    getVisual((await params).slug),
    getTranslations("visual"),
    getLocale(),
  ]);
  const lang = lesson.locale === locale ? undefined : lesson.locale;
  return (
    <>
      <PageGlow />
      <main className="mx-auto flex w-full max-w-[1360px] min-w-0 flex-col gap-4 px-4 pt-10 pb-16 sm:px-6">
        <header className="flex flex-col gap-2.5">
          <p className="text-12 tracking-8 text-accent m-0 font-semibold uppercase">
            {t("eyebrow")}
          </p>
          <h1
            lang={lang}
            className="font-heading text-36 text-fg m-0 leading-[1.15] font-bold wrap-anywhere"
          >
            {lesson.title}
          </h1>
          <p lang={lang} className="text-17 text-muted m-0 max-w-[760px] leading-[1.6]">
            {lesson.summary}
          </p>
          <VisualMeta lesson={lesson} />
        </header>
        <VisualLessonView lesson={lesson} headingLevel={2} />
      </main>
    </>
  );
}

import type { Schemas } from "@kubesec/api-client";
import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { Suspense } from "react";
import { redirect } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { DotList } from "@/components/content";
import { LessonVideo } from "@/components/live/lesson-video";
import { Studio } from "@/components/live/studio";
import { loadOptional } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { serverTime } from "@/lib/live";
import { uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("studio");
  return { title: t("title") };
}

/** LiveStudio.dc.html — /live/[id]/studio, only for the lesson's teacher (others see the lesson). */
export default async function StudioPage({ params }: { params: Promise<{ id: string }> }) {
  const id = uuidParam((await params).id);
  const path = { params: { path: { id } } };
  const studio = await loadOptional((api) => api.GET("/api/v1/live/{id}/studio", path));
  if (!studio) redirect({ href: routes.liveLesson(id), locale: await getLocale() });
  const [t, questions] = await Promise.all([
    getTranslations("studio"),
    loadOptional((api) => api.GET("/api/v1/live/{id}/questions", path)),
  ]);
  const { lesson } = studio;
  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="studio-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="studio-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p lang={contentLang(lesson)} className="text-16 text-muted m-0">
            <DotList items={[lesson.title, lesson.className]} />
          </p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content px-6 pt-2 pb-16">
        <Studio
          studio={studio}
          questions={questions ?? []}
          serverNow={serverTime()}
          video={
            lesson.provider === "youtube" ? (
              <Suspense fallback={null}>
                <Video lesson={lesson} />
              </Suspense>
            ) : null
          }
        />
      </main>
    </>
  );
}

/** Asks YouTube through the API, so the studio does not wait for it. */
async function Video({ lesson }: { lesson: Schemas["LiveLesson"] }) {
  const video = await loadOptional((api) =>
    api.GET("/api/v1/live/{id}/video", { params: { path: { id: lesson.id } } }),
  );
  return video ? <LessonVideo lessonId={lesson.id} state={lesson.state} video={video} /> : null;
}

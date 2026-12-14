import { Avatar, Button, FocusHeader, FocusTitle, VideoPlayer } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonSidebar } from "@/components/learn/lesson-sidebar";
import { getLearner } from "@/lib/learner";
import { getLearnCourse, getVideoLesson, lessonPlayer } from "@/lib/mock/learn";
import { learnItemHref, routes } from "@/lib/navigation";

type Params = Promise<{ course: string; lesson: string }>;

async function load(params: Params) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const course = getLearnCourse(courseSlug);
  const lesson = course && getVideoLesson(course, lessonSlug);
  if (!course || !lesson) notFound();
  return { course, lesson };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lesson } = await load(params);
  return { title: lesson.item.title };
}

/**
 * Lesson.dc.html — /learn/[course]/[lesson]. Every video lesson of a course with lesson data
 * renders here; the poster shows the module title as designed.
 * Below 961px the sidebar wraps under the player, so the video comes first (agreed).
 */
export default async function LessonPage({ params }: { params: Params }) {
  const [{ course, lesson }, learner, t, tc] = await Promise.all([
    load(params),
    getLearner(),
    getTranslations("lesson"),
    getTranslations("common"),
  ]);
  const { item, module, previous, next } = lesson;

  return (
    <div className="flex min-h-screen flex-wrap">
      <LessonSidebar course={course} current={item.slug} />
      <main className="flex min-w-0 flex-[999_1_640px] flex-col max-[961px]:order-first">
        <FocusHeader
          start={<FocusTitle href={routes.learn} linkLabel={tc("cabinet")} title={item.title} />}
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
          <VideoPlayer
            src={lessonPlayer.src}
            title={module.title}
            placeholder={lessonPlayer}
            labels={{
              play: t("player.play"),
              pause: t("player.pause"),
              progress: t("player.progress"),
              speed: t("player.speed"),
              captions: t("player.captions"),
              fullscreen: t("player.fullscreen"),
            }}
          />
          <div className="flex flex-wrap justify-between gap-3">
            {previous ? (
              <Button asChild variant="outline" size="sm" className="px-[19px]">
                <Link href={learnItemHref(course.slug, previous)}>{t("previous")}</Link>
              </Button>
            ) : (
              <span />
            )}
            {next ? (
              <Button asChild size="sm">
                <Link href={learnItemHref(course.slug, next)}>
                  {t("next", { name: next.short ?? next.title })}
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

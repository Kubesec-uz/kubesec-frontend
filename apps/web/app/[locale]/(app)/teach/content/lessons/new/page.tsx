import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { NewLessonForm } from "@/components/teach/new-lesson-form";
import { Panel } from "@/components/teach/panel";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { Link } from "@/i18n/navigation";
import { load } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { isUuid } from "@/lib/params";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("teach.content.create");
  return { title: t("title") };
}

type Search = Promise<{ course?: string }>;

/**
 * /teach/content/lessons/new?course=: a new lesson in a course the teacher teaches. A course
 * that is not theirs (or no course) is the not-found page, as the API answers 404 for it.
 */
export default async function NewLessonPage({ searchParams }: { searchParams: Search }) {
  if (!(await teacherSession())) return <TeachersOnly />;
  const { course: courseId } = await searchParams;
  if (!courseId || !isUuid(courseId)) notFound();
  const [t, content, visuals] = await Promise.all([
    getTranslations("teach.content.create"),
    load((api) => api.GET("/api/v1/teach/content")),
    load((api) => api.GET("/api/v1/teach/visual-lessons")),
  ]);
  const course = content.courses.find((item) => item.id === courseId);
  if (!course) notFound();
  return (
    <TeachShell
      active="content"
      title={t("title")}
      subtitle={
        <Link href={routes.teachContent} className="hover:text-fg touch-target">
          ← {t("back")}
        </Link>
      }
    >
      <Panel id="new-lesson" title={<span lang={CONTENT_LANG}>{course.title}</span>}>
        <p className="text-14 text-muted m-0">{t("text")}</p>
        <NewLessonForm
          courseId={course.id}
          modules={course.modules.map((part) => ({ id: part.id, title: part.title }))}
          visuals={visuals.map((visual) => ({ id: visual.id, title: visual.title ?? visual.slug }))}
        />
      </Panel>
    </TeachShell>
  );
}

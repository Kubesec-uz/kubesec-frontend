import { AdminPageHeader, Badge, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Content, contentLang } from "@/components/content";
import { LessonForm } from "@/components/courses/lesson-form";
import { Panel } from "@/components/panel";
import { load, loadCourse } from "@/lib/api";
import { routes } from "@/lib/navigation";
import { lessonKindTone } from "@/lib/tones";

type Props = { params: Promise<{ id: string; lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, lesson } = await params;
  const course = await loadCourse(id);
  return {
    title: course.modules.flatMap((item) => item.lessons).find((item) => item.id === lesson)?.title,
  };
}

/** /courses/[id]/lessons/[lesson] — not designed: the editor of a lesson of any kind. */
export default async function LessonEditorPage({ params }: Props) {
  const { id, lesson: lessonId } = await params;
  const course = await loadCourse(id);
  if (!course.modules.some((item) => item.lessons.some((entry) => entry.id === lessonId))) {
    notFound();
  }
  const lesson = await load((api) =>
    api.GET("/api/v1/admin/lessons/{id}", { params: { path: { id: lessonId } } }),
  );
  const t = await getTranslations("lessonEditor");
  const te = await getTranslations("courseEditor");
  return (
    <>
      <AdminPageHeader
        title={<Content of={lesson}>{lesson.title}</Content>}
        subtitle={
          <Link href={routes.course(course.id)} className="text-muted hover:text-fg">
            ← <span lang={contentLang(course)}>{course.title}</span>
          </Link>
        }
        actions={
          <>
            <Badge tone={lessonKindTone[lesson.content.kind]}>
              {te(`kind.${lesson.content.kind}`)}
            </Badge>
            <Button type="submit" form="lesson-form">
              {te("save")}
            </Button>
          </>
        }
      />
      <Panel id="lesson" title={t("lesson")} className="max-w-[980px]">
        <LessonForm
          key={lesson.id}
          id="lesson-form"
          lesson={lesson}
          slugFixed={!!course.publishedAt}
        />
      </Panel>
    </>
  );
}

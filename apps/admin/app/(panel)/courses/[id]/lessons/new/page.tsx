import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Content, contentLang } from "@/components/content";
import { NewLessonForm } from "@/components/courses/new-lesson-form";
import { Panel } from "@/components/panel";
import { loadCourse } from "@/lib/api";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("lessonEditor");
  return { title: t("newTitle") };
}

/** /courses/[id]/lessons/new?module=… — not designed: "+ dars". */
export default async function NewLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ module?: string }>;
}) {
  const course = await loadCourse((await params).id);
  const { module: moduleId } = await searchParams;
  const parent = course.modules.find((item) => item.id === moduleId);
  if (!parent) notFound();
  const t = await getTranslations("lessonEditor");
  return (
    <>
      <AdminPageHeader
        title={t("newTitle")}
        subtitle={
          <>
            <Link
              href={routes.course(course.id)}
              lang={contentLang(course)}
              className="text-muted hover:text-fg"
            >
              {course.title}
            </Link>{" "}
            / <Content of={parent}>{parent.title}</Content>
          </>
        }
      />
      <Panel id="new-lesson" title={t("lesson")} className="max-w-[720px]">
        <NewLessonForm course={course.id} module={parent.id} />
      </Panel>
    </>
  );
}

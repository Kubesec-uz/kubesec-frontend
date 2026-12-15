import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewCourseForm } from "@/components/courses/new-course-form";
import { Panel } from "@/components/panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("courseEditor");
  return { title: t("newTitle") };
}

/** /courses/new — not designed: the first step of "+ Yangi kurs". */
export default async function NewCoursePage() {
  const t = await getTranslations("courseEditor");
  return (
    <>
      <AdminPageHeader title={t("newTitle")} subtitle={t("newText")} />
      <Panel id="new-course" title={t("details")} className="max-w-[720px]">
        <NewCourseForm />
      </Panel>
    </>
  );
}

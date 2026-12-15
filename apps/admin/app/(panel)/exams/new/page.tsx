import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NewExamForm } from "@/components/exams/exam-forms";
import { Panel } from "@/components/panel";
import { loadAllCourses } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("examBuilder");
  return { title: t("newTitle") };
}

/** /exams/new — not designed: the first step of "+ Yangi imtihon". */
export default async function NewExamPage() {
  const [courses, t] = await Promise.all([loadAllCourses(), getTranslations("examBuilder")]);
  return (
    <>
      <AdminPageHeader title={t("newTitle")} subtitle={t("newText")} />
      <Panel id="new-exam" title={t("settings")} className="max-w-[820px]">
        <NewExamForm courses={courses} />
      </Panel>
    </>
  );
}

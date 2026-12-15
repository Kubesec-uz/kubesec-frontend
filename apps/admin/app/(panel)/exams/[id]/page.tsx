import { AdminPageHeader, Badge, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ExamSettingsForm } from "@/components/exams/exam-forms";
import { ExamStatus } from "@/components/exams/exam-status";
import { Questions } from "@/components/exams/questions";
import { Panel } from "@/components/panel";
import { loadCourse, loadExam } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { contentStatusTone } from "@/lib/tones";
import { webUrl } from "@/lib/web";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await loadExam((await params).id);
  return { title };
}

/**
 * AdminExams.dc.html — /exams/[id]. "Saqlash" saves the settings; every question has its own
 * button, so that one unfinished question does not hold up the others.
 */
export default async function ExamBuilderPage({ params }: Props) {
  const exam = await loadExam((await params).id);
  const [course, t, tc] = await Promise.all([
    loadCourse(exam.courseId),
    getTranslations("examBuilder"),
    getTranslations("courses"),
  ]);
  const preview = exam.status === "published" ? webUrl(`/learn/${course.slug}/exam`) : null;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("breadcrumb", { exam: `${course.code} · ${exam.title}` })}
        actions={
          <>
            <Badge tone={contentStatusTone[exam.status]}>{tc(`status.${exam.status}`)}</Badge>
            {preview ? (
              <Button asChild {...outlineButton}>
                <a href={preview}>{t("preview")}</a>
              </Button>
            ) : null}
            <Button type="submit" form="exam-form">
              {t("save")}
            </Button>
          </>
        }
      />
      <Panel id="exam-settings" title={t("settings")}>
        <ExamSettingsForm id="exam-form" exam={exam} />
      </Panel>
      <Panel id="exam-status" title={t("publication")}>
        <p className="text-15 text-muted m-0">{t(`statusText.${exam.status}`)}</p>
        <ExamStatus id={exam.id} status={exam.status} />
      </Panel>
      <Questions exam={exam} />
    </>
  );
}

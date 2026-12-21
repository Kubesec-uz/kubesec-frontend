"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Field, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { contentLang } from "@/components/content";
import { ExamFields, examOf } from "@/components/exams/exam-fields";
import { ActionForm } from "@/components/forms/action-form";
import { createExam, updateExam } from "@/lib/actions/exams";
import { text } from "@/lib/form";

/** "+ Yangi imtihon": the course it belongs to, then the settings. */
export function NewExamForm({ courses }: { courses: Schemas["AdminCourse"][] }) {
  const t = useTranslations("examBuilder");
  return (
    <ActionForm save={(form) => createExam({ courseId: text(form, "courseId"), ...examOf(form) })}>
      {(pending) => (
        <>
          <Field label={t("fields.course")} hint={t("hints.course")}>
            <Select size="md" name="courseId" required defaultValue="">
              <option value="" disabled>
                {t("chooseCourse")}
              </option>
              {courses.map((course) => (
                <option key={course.id} value={course.id} lang={contentLang(course)}>
                  {course.code} · {course.title}
                </option>
              ))}
            </Select>
          </Field>
          <ExamFields />
          <Button type="submit" loading={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

/** "Sozlamalar" of AdminExams.dc.html. */
export function ExamSettingsForm({ id, exam }: { id: string; exam: Schemas["AdminExamDetail"] }) {
  return (
    <ActionForm id={id} save={(form) => updateExam(exam.id, examOf(form))}>
      <ExamFields title={exam.title} settings={exam.settings} />
    </ActionForm>
  );
}

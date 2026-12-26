"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, CheckboxOption, Field, Input, Select, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { courseLessons, createAssignment, type OutlineLesson } from "@/lib/actions/classroom";
import { TARGET_KINDS, type TargetKind } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";

const LESSON_KINDS = ["video", "text", "lab", "quiz"] as const;
const isLessonKind = (kind: string): kind is (typeof LESSON_KINDS)[number] =>
  (LESSON_KINDS as readonly string[]).includes(kind);

type Course = { id: string; slug: string; title: string };
export type LabChoice = { id: string; title: string };

/**
 * "Topshiriq berish": one lesson of a course, a whole course, a quiz lesson or a lab of the
 * catalogue (backend D-256), with a deadline in Tashkent time.
 */
export function AssignmentForm({
  classId,
  courses,
  labs,
}: {
  classId: string;
  courses: Course[];
  labs: LabChoice[];
}) {
  const t = useTranslations("classes.assign");
  const tk = useTranslations("classes.kind");
  const [result, action, pending] = useActionState(
    createAssignment.bind(null, classId),
    null as ActionResult | null,
  );
  const [kind, setKind] = useState<TargetKind>("lesson");
  const [slug, setSlug] = useState(courses[0]?.slug ?? "");
  const [lessons, setLessons] = useState<OutlineLesson[]>([]);
  const [loading, startLoading] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const fromCourse = kind === "lesson" || kind === "quiz";

  useEffect(() => {
    if (!fromCourse || !slug) return;
    let current = true;
    startLoading(async () => {
      const answer = await courseLessons(slug);
      if (current) setLessons(answer.ok ? answer.data : []);
    });
    return () => {
      current = false;
    };
  }, [fromCourse, slug]);

  useEffect(() => {
    if (result?.ok) {
      form.current?.reset();
      toast({ tone: "success", title: t("sent") });
    }
  }, [result, t]);

  const course = courses.find((item) => item.slug === slug);
  const offered = kind === "quiz" ? lessons.filter((lesson) => lesson.kind === "quiz") : lessons;
  return (
    <form ref={form} action={action} className="flex flex-col gap-3.5">
      <Field label={t("kind")}>
        <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as TargetKind)}>
          {TARGET_KINDS.map((item) => (
            <option key={item} value={item}>
              {t(item)}
            </option>
          ))}
        </Select>
      </Field>
      {kind === "lab" ? (
        <Field label={t("pickLab")} hint={labs.length === 0 ? t("noLabs") : t("labNote")}>
          <Select name="targetId" required disabled={labs.length === 0}>
            {labs.map((lab) => (
              <option key={lab.id} lang={CONTENT_LANG} value={lab.id}>
                {lab.title}
              </option>
            ))}
          </Select>
        </Field>
      ) : (
        <Field label={t("course")}>
          <Select value={slug} onChange={(e) => setSlug(e.target.value)}>
            {courses.map((item) => (
              <option key={item.id} lang={CONTENT_LANG} value={item.slug}>
                {item.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {kind === "course" ? <input type="hidden" name="targetId" value={course?.id ?? ""} /> : null}
      {fromCourse ? (
        <Field
          label={t(kind === "quiz" ? "pickQuiz" : "pickLesson")}
          hint={kind === "quiz" && !loading && offered.length === 0 ? t("noQuizzes") : undefined}
        >
          <Select name="targetId" required disabled={loading || offered.length === 0}>
            {offered.map((lesson) => (
              <option key={lesson.id} lang={CONTENT_LANG} value={lesson.id}>
                {lesson.title}
                {kind === "lesson"
                  ? ` (${isLessonKind(lesson.kind) ? tk(lesson.kind) : lesson.kind})`
                  : ""}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <Field label={t("due")} hint={t("dueHint")}>
        <Input type="datetime-local" name="dueAt" />
      </Field>
      <CheckboxOption name="allowLate" label={t("allowLate")} />
      <FormError result={result} />
      <Button type="submit" size="md" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}

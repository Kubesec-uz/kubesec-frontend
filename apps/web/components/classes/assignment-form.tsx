"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, CheckboxOption, Field, Input, Select, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { courseLessons, createAssignment, type OutlineLesson } from "@/lib/actions/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";

const LESSON_KINDS = ["video", "text", "lab", "quiz"] as const;
const isLessonKind = (kind: string): kind is (typeof LESSON_KINDS)[number] =>
  (LESSON_KINDS as readonly string[]).includes(kind);

type Course = { id: string; slug: string; title: string };

/** "Topshiriq berish": a course, or one lesson of a course, from the catalog; a deadline. */
export function AssignmentForm({ classId, courses }: { classId: string; courses: Course[] }) {
  const t = useTranslations("classes.assign");
  const tk = useTranslations("classes.kind");
  const [result, action, pending] = useActionState(
    createAssignment.bind(null, classId),
    null as ActionResult | null,
  );
  const [kind, setKind] = useState<"course" | "lesson">("lesson");
  const [slug, setSlug] = useState(courses[0]?.slug ?? "");
  const [lessons, setLessons] = useState<OutlineLesson[]>([]);
  const [loading, startLoading] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (kind !== "lesson" || !slug) return;
    let current = true;
    startLoading(async () => {
      const answer = await courseLessons(slug);
      if (current) setLessons(answer.ok ? answer.data : []);
    });
    return () => {
      current = false;
    };
  }, [kind, slug]);

  useEffect(() => {
    if (result?.ok) {
      form.current?.reset();
      toast({ tone: "success", title: t("sent") });
    }
  }, [result, t]);

  const course = courses.find((item) => item.slug === slug);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3.5">
      <Field label={t("kind")}>
        <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="lesson">{t("lesson")}</option>
          <option value="course">{t("course")}</option>
        </Select>
      </Field>
      <Field label={t("course")}>
        <Select value={slug} onChange={(e) => setSlug(e.target.value)}>
          {courses.map((item) => (
            <option key={item.id} lang={CONTENT_LANG} value={item.slug}>
              {item.title}
            </option>
          ))}
        </Select>
      </Field>
      {kind === "course" ? (
        <input type="hidden" name="targetId" value={course?.id ?? ""} />
      ) : (
        <Field label={t("pickLesson")}>
          <Select name="targetId" required disabled={loading || lessons.length === 0}>
            {lessons.map((lesson) => (
              <option key={lesson.id} lang={CONTENT_LANG} value={lesson.id}>
                {lesson.title} ({isLessonKind(lesson.kind) ? tk(lesson.kind) : lesson.kind})
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label={t("due")}>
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

"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, dismissToast, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useOptimistic, useRef } from "react";
import { inLang } from "@/components/content";
import { FormError, useProblemText } from "@/components/form-error";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";

/**
 * "Kursga yozilish": enrols the learner and opens the first lesson that is not done.
 *
 * `optimistic` (a signed-in learner whose plan includes the course, so the answer is almost
 * always yes): the button and a toast say "Kursga yozildingiz" at once, while the lesson loads.
 * If the API says no, both are taken back and an error toast offers "Qayta urinish".
 */
export function EnrollButton({
  action,
  course,
  optimistic = false,
  size = "block",
  id,
}: {
  action: () => Promise<ActionResult>;
  course: { slug: string; title: string };
  optimistic?: boolean;
  /** `block`: the course card's full-width button; `lg`: the start bar's. */
  size?: "block" | "lg";
  id?: string;
}) {
  const t = useTranslations("courseDetail");
  const problemText = useProblemText();
  const form = useRef<HTMLFormElement>(null);
  const [enrolled, setEnrolled] = useOptimistic(false);
  const [result, submit, pending] = useActionState(async () => {
    if (!optimistic) return action();
    setEnrolled(true);
    const shown = toast({
      tone: "success",
      title: t("enrolled"),
      description: t.rich("enrolledText", {
        course: course.title,
        content: inLang(contentLang(course)),
      }),
      action: { label: t("toLesson"), href: `${routes.learn}/${course.slug}` },
    });
    // On success the action redirects to the lesson (Next settles that by itself) and the toast
    // stays. Only an answer that says no comes back here.
    const next = await action();
    if (next.ok) return next;
    dismissToast(shown);
    toast({
      tone: "error",
      title: t("enrollFailed"),
      description: problemText(next),
      action: { label: t("retry"), onClick: () => form.current?.requestSubmit() },
    });
    return next;
  }, null);

  return (
    <form ref={form} id={id} action={submit} className="flex flex-col gap-2.5">
      {/* size="block": 14px padding + the 1px transparent border = the design's 15px. */}
      <Button
        type="submit"
        size={size}
        loading={pending && !enrolled}
        loadingText={t("enrollPending")}
        // Already sent: a second press does nothing.
        onClick={(event) => {
          if (enrolled) event.preventDefault();
        }}
        aria-disabled={enrolled || undefined}
      >
        {enrolled ? (
          <span className="motion-fade inline-flex items-center gap-2">
            <span aria-hidden="true" className="motion-pop">
              ✓
            </span>
            {t("enrolled")}
          </span>
        ) : (
          t("enroll")
        )}
      </Button>
      {optimistic ? null : <FormError result={result} />}
    </form>
  );
}

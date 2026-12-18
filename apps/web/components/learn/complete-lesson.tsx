"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { motion } from "@kubesec/tokens";
import { Button, prefersReducedMotion } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { FormError } from "@/components/form-error";
import { kubeTotal } from "@/lib/actions/learning";
import { NEXT_LESSON_ID } from "./ids";
import { PointsEarned } from "./points-earned";

type Sent = { result: ActionResult<Schemas["LessonProgress"]>; before: number | null };

/**
 * "Darsni tugatdim" under a video or a text. When the lesson counts, the points it earned appear
 * next to "✓ Dars tugatildi", and the next lesson's link slides in a little and takes the focus
 * (the pressed button is gone; the next lesson is where the learner goes on).
 */
export function CompleteLesson({
  action,
  done,
}: {
  action: () => Promise<ActionResult<Schemas["LessonProgress"]>>;
  done: boolean;
}) {
  const t = useTranslations("lesson");
  const [sent, submit, pending] = useActionState<Sent | null>(async () => {
    // The total before, to show what the completion really earned.
    const before = await kubeTotal();
    return { result: await action(), before };
  }, null);
  const result = sent?.result ?? null;
  const counted = result?.ok && result.data.verified;

  useEffect(() => {
    if (!result?.ok) return;
    const next = document.getElementById(NEXT_LESSON_ID);
    if (!next) return;
    next.focus();
    slideIn(next);
  }, [result]);

  return (
    <div role="status" className="flex flex-wrap items-center gap-3">
      {done ? (
        <span className="text-15 text-green-light font-semibold">{t("completed")}</span>
      ) : (
        <form action={submit}>
          <Button type="submit" variant="success" size="md" loading={pending}>
            {t("complete")}
          </Button>
        </form>
      )}
      {counted && sent?.before != null ? <PointsEarned before={sent.before} /> : null}
      <FormError result={result} />
    </div>
  );
}

/** "Keyingi dars" slides in 16 px from the left once a lesson counts. Reduced motion: none. */
export function slideIn(element: HTMLElement) {
  if (prefersReducedMotion() || !element.animate) return;
  element.animate([{ transform: "translateX(-16px)" }, { transform: "none" }], {
    duration: motion.ms.slow,
    easing: motion.easing.enter,
  });
}

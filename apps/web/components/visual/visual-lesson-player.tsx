"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { VisualPlayer, type PlayerLabels } from "@kubesec/visual-lesson";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

/**
 * The visual-lesson player with this app's words and links. With `complete` (a lesson of a
 * course) the last step reports the lesson complete, once; the standalone page and a picture
 * inside a text report nothing.
 */
export function VisualLessonPlayer({
  lesson,
  complete,
  done = false,
  headingLevel = 2,
}: {
  lesson: Schemas["PublicVisualLesson"];
  complete?: () => Promise<ActionResult>;
  /** The lesson already counts. */
  done?: boolean;
  headingLevel?: 2 | 3;
}) {
  const t = useTranslations("visual");
  const locale = useLocale();
  const labels: PlayerLabels = {
    player: t("player", { title: lesson.title }),
    stepOf: (step, total) => t("stepOf", { step, total }),
    steps: t("steps"),
    previous: t("previous"),
    next: t("next"),
    goals: t("goals"),
    goalsDone: (count, total) => t("goalsDone", { done: count, total }),
    goalDone: t("goalDone"),
    goalOpen: t("goalOpen"),
    code: t("code"),
    copy: t("copy"),
    copied: t("copied"),
    labEyebrow: t("labEyebrow"),
    lab: (title) => t("lab", { title }),
    completed: t("completed"),
    completeFailed: t("completeFailed"),
    retry: t("retry"),
    picture: (title) => t("picture", { title }),
    scene: {
      legend: t("legend.title"),
      ok: t("legend.ok"),
      blocked: t("legend.blocked"),
      warning: t("legend.warning"),
      wall: t("legend.wall"),
    },
  };
  return (
    <VisualPlayer
      lesson={lesson}
      labels={labels}
      headingLevel={headingLevel}
      // The texts say their language when the lesson fell back to Uzbek (WCAG 3.1.2).
      lang={lesson.locale === locale ? undefined : lesson.locale}
      completed={done}
      onComplete={complete ? async () => (await complete()).ok : undefined}
      // A lab has no page of its own: the card opens the lab catalogue.
      labHref={routes.play}
      renderLabLink={({ href, className, children }) => (
        <Link href={href} className={className} data-lab-card={lesson.labTemplate?.id}>
          {children}
        </Link>
      )}
    />
  );
}

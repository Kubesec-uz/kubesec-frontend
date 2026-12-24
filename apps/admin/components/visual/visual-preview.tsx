"use client";

import {
  resolveLesson,
  VisualPlayer,
  type Language,
  type PlayerLabels,
  type VisualData,
} from "@kubesec/visual-lesson";
import { useTranslations } from "next-intl";

/**
 * A document drawn by the player readers get, in one language. A text the language lacks is
 * shown in Uzbek, so an unfinished translation can still be looked at; readers never get such a
 * mix (the whole lesson falls back to Uzbek).
 */
export function VisualPreview({
  slug,
  data,
  language,
  step = 0,
  note,
}: {
  slug: string;
  data: VisualData;
  language: Language;
  /** The step it opens on. */
  step?: number;
  /** Added to the player's name, when the page shows two of them ("Version 2"). */
  note?: string;
}) {
  const t = useTranslations("visuals.player");
  const lesson = resolveLesson(slug, data, language, {
    lenient: true,
    labTitle: data.labTemplate ?? null,
  });
  const labels: PlayerLabels = {
    player: t("player", { title: [lesson.title || slug, note].filter(Boolean).join(", ") }),
    stepOf: (current, total) => t("stepOf", { step: current, total }),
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
  if (lesson.steps.length === 0 || lesson.scene.nodes.length === 0) {
    return <p className="text-14 text-muted m-0">{t("empty")}</p>;
  }
  return (
    <VisualPlayer
      // Another step chosen in the editor, or another language, starts the player there.
      key={`${language}:${step}`}
      lesson={lesson}
      labels={labels}
      initialStep={Math.min(step, lesson.steps.length - 1)}
      headingLevel={3}
      lang={language}
    />
  );
}

"use client";

import {
  resolveLesson,
  VisualPlayer,
  type Language,
  type PlayerLabels,
  type VisualData,
} from "@kubesec/visual-lesson";
import { reader, type VisualEditorMessages } from "./messages";

type Text = { uz: unknown; ru?: unknown; en?: unknown } | null | undefined;

/**
 * The Uzbek texts the preview shows where a language has none (strings, and the node lists of
 * steps' texts by identity), so that each is marked `lang="uz"` and read as Uzbek.
 */
function uzbekShown(data: VisualData, language: "ru" | "en"): Set<unknown> {
  const shown = new Set<unknown>();
  const check = (text: Text) => {
    if (!text) return;
    const own = text[language];
    const has = typeof own === "string" ? own !== "" : Array.isArray(own) && own.length > 0;
    if (!has) shown.add(text.uz);
  };
  check(data.title);
  check(data.summary);
  data.goals?.forEach(check);
  data.scene.groups?.forEach((group) => check(group.label));
  data.scene.nodes.forEach((node) => check(node.label));
  data.scene.links?.forEach((link) => check(link.label));
  for (const step of data.steps) {
    check(step.short);
    check(step.title);
    check(step.text);
    check(step.description);
    step.points?.forEach(check);
  }
  return shown;
}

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
  texts,
}: {
  slug: string;
  data: VisualData;
  language: Language;
  /** The step it opens on. */
  step?: number;
  /** Added to the player's name, when the page shows two of them ("Version 2"). */
  note?: string;
  /** The player's words: the `player` part of the editor's texts. */
  texts: VisualEditorMessages["player"];
}) {
  const t = reader(texts);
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
  const uzbek = language === "uz" ? null : uzbekShown(data, language);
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
      langOf={uzbek ? (value) => (uzbek.has(value) ? "uz" : undefined) : undefined}
    />
  );
}

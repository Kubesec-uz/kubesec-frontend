import type { Schemas } from "@kubesec/api-client";

/** A question while it is being edited. */
export type Question = { text: string; hint: string; options: string[]; correct: number | null };

export const OPTIONS = { min: 2, max: 8 } as const;
export const emptyQuestion: Question = { text: "", hint: "", options: ["", ""], correct: null };

export const fromDraft = (draft: Schemas["QuestionDraft"]): Question => ({
  text: draft.text,
  hint: draft.hint ?? "",
  options: draft.options,
  correct: draft.correctIndex ?? null,
});

export const toDraft = ({ text, hint, options, correct }: Question): Schemas["QuestionDraft"] => ({
  text: text.trim(),
  hint: hint.trim() || null,
  options: options.map((option) => option.trim()),
  correctIndex: correct,
});

/** Takes an option away; the right answer stays the same option, or has to be chosen again. */
export function withoutOption(question: Question, index: number): Question {
  const { correct } = question;
  return {
    ...question,
    options: question.options.filter((_, i) => i !== index),
    correct: correct === null || correct === index ? null : correct > index ? correct - 1 : correct,
  };
}

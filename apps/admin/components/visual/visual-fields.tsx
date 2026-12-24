"use client";

import { Field, Input, Textarea } from "@kubesec/ui";
import type { Language, Localized, VisualData } from "@kubesec/visual-lesson/document";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { problemsAt, withText, type Problem } from "@/lib/visual";

/** What every part of the editor gets: the document, the language shown, and how to change it. */
export type Tools = {
  data: VisualData;
  language: Language;
  /** The API's problems, by JSON pointer into the document. */
  problems: readonly Problem[];
  /** Pointers of the texts that lack the language shown. */
  missing: readonly string[];
  /**
   * Changes the document. With a `tag` (a field's pointer), changes that follow each other
   * quickly are one step of the history.
   */
  edit: (change: (data: VisualData) => VisualData, tag?: string) => void;
};

const LANGUAGE_END = /\/(uz|ru|en)$/;

/**
 * The problems at a value, as the line under its field. A problem of another language than the
 * one shown says which ("UZ: …"), since its field is on another tab.
 */
export function problemLine(tools: Tools, pointer: string): string | undefined {
  const found = problemsAt(tools.problems, pointer);
  if (found.length === 0) return undefined;
  return found
    .map((problem) => {
      const language = LANGUAGE_END.exec(problem.field)?.[1];
      return language && language !== tools.language
        ? `${language.toUpperCase()}: ${problem.message}`
        : problem.message;
    })
    .join(" ");
}

/** A label, with "not translated" after it when the text lacks the language shown. */
export function TextLabel({
  tools,
  pointer,
  children,
}: {
  tools: Tools;
  pointer: string;
  children: ReactNode;
}) {
  const t = useTranslations("visuals.editor");
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span>{children}</span>
      {tools.missing.includes(pointer) ? (
        <span data-missing={pointer} className="text-12 text-warning">
          {t("missing")}
        </span>
      ) : null}
    </span>
  );
}

/** One text of the document in the language shown. */
export function LocalField({
  tools,
  label,
  hint,
  pointer,
  value,
  onChange,
  rows,
  maxLength,
  required,
}: {
  tools: Tools;
  label: string;
  hint?: string;
  /** JSON pointer of the text (`/steps/0/title`): where its problems and its history tag are. */
  pointer: string;
  value: Localized | null | undefined;
  onChange: (data: VisualData, value: Localized) => VisualData;
  /** A textarea of so many rows instead of a one-line field. */
  rows?: number;
  maxLength?: number;
  required?: boolean;
}) {
  const { language } = tools;
  const text = value?.[language] ?? "";
  const change = (next: string) =>
    tools.edit((data) => onChange(data, withText(value, language, next)), pointer);
  const shared = {
    lang: language,
    value: text,
    maxLength,
    "data-field": pointer,
    "aria-required": required || undefined,
  };
  return (
    <Field
      label={
        <TextLabel tools={tools} pointer={pointer}>
          {label}
        </TextLabel>
      }
      hint={hint}
      error={problemLine(tools, pointer)}
    >
      {rows ? (
        <Textarea {...shared} rows={rows} onChange={(event) => change(event.target.value)} />
      ) : (
        <Input {...shared} size="md" onChange={(event) => change(event.target.value)} />
      )}
    </Field>
  );
}

/** A small text button of a list row ("Delete", "Up"). */
export function RowButton({
  onClick,
  disabled,
  label,
  children,
  danger,
}: {
  onClick: () => void;
  disabled?: boolean;
  /** The full name, when the visible text is short. */
  label?: string;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={
        "touch-target border-line-strong text-13 hover:border-line-stronger rounded-xs border bg-transparent px-2.5 py-1.5 disabled:opacity-50 " +
        (danger ? "text-danger" : "text-body hover:text-fg")
      }
    >
      {children}
    </button>
  );
}

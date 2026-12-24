"use client";

import { Field, Input, Textarea } from "@kubesec/ui";

/** The look of the small buttons of the editor (move, delete, toolbar). */
export const control =
  "touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px] aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

/** One labelled text of a block: a line, or several with `rows`. */
export function TextField({
  label,
  hint,
  value,
  onChange,
  max,
  required,
  rows,
  lang,
  error,
  type,
  mono,
  className,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  required?: boolean;
  rows?: number;
  /** Absent for an address or an id: it is not a text in the page's language. */
  lang?: string;
  error?: string;
  type?: "text" | "url";
  /** Code, ids and file names are written in the monospace face. */
  mono?: boolean;
  className?: string;
}) {
  const technical = type === "url" || mono;
  const shared = {
    lang,
    value,
    maxLength: max,
    required,
    "aria-required": required,
    "aria-invalid": error ? true : undefined,
    className: mono ? "font-mono" : undefined,
  } as const;
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {rows ? (
        <Textarea {...shared} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input
          {...shared}
          size="md"
          // An address may be a site path ("/courses"), which type="url" would refuse.
          type="text"
          inputMode={type === "url" ? "url" : undefined}
          autoCapitalize={technical ? "none" : undefined}
          spellCheck={technical ? false : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

/** A problem of a whole list (none, or too many). */
export function ListError({ text }: { text?: string }) {
  return text ? (
    <span role="alert" className="text-13 text-danger">
      {text}
    </span>
  ) : null;
}

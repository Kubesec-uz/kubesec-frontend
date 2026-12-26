"use client";

import { Field, Input, Select } from "@kubesec/ui";
import { useState } from "react";
import { fill, type EditorMessages } from "./messages";
import type { Reference } from "./tools";

/** With more choices than this the list gets a search field. */
const SEARCH_FROM = 8;

/**
 * Chooses what a block points at (a quiz lesson, a lab template, a recording) from a list the
 * screen loaded: a native select, and above it a search by title or id once the list is long. An
 * id that is not in the list (deleted since, or not loaded) stays chosen and is shown as it is.
 */
export function ReferencePicker({
  label,
  hint,
  value,
  onChange,
  options,
  texts,
  error,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (id: string) => void;
  options: readonly Reference[];
  texts: EditorMessages["picker"];
  error?: string;
}) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const found = wanted
    ? options.filter(
        (option) =>
          option.id.toLowerCase().includes(wanted) || option.title.toLowerCase().includes(wanted),
      )
    : options;
  const chosen = options.find((option) => option.id === value);
  // The chosen one stays in the list while the search hides it.
  const shown = chosen && !found.includes(chosen) ? [chosen, ...found] : found;
  return (
    <div className="flex flex-wrap items-start gap-3.5">
      {options.length > SEARCH_FROM ? (
        <Field
          label={texts.search}
          hint={fill(texts.count, { shown: found.length, total: options.length })}
          className="flex-[1_1_200px]"
        >
          <Input
            size="md"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // Enter searches; it must not send the form around.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        </Field>
      ) : null}
      <Field label={label} hint={hint} error={error} className="flex-[2_1_260px]">
        <Select
          size="md"
          required
          aria-required
          aria-invalid={error ? true : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{options.length === 0 ? texts.none : texts.choose}</option>
          {value !== "" && !chosen ? (
            <option value={value}>{fill(texts.unknown, { id: value })}</option>
          ) : null}
          {shown.map((option) => (
            <option key={option.id} value={option.id} lang={option.lang}>
              {option.title}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/**
 * Chooses the visual lesson of a block. Until the screen has a list of them, the id is typed (or
 * pasted) and the server answers whether it exists; with a list this is the same picker as for
 * the other references. The block editor only knows this component.
 */
export function VisualPicker({
  label,
  hint,
  value,
  onChange,
  options,
  texts,
  error,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (id: string) => void;
  options?: readonly Reference[];
  texts: EditorMessages["picker"];
  error?: string;
}) {
  if (options) {
    return (
      <ReferencePicker
        label={label}
        value={value}
        onChange={onChange}
        options={options}
        texts={texts}
        error={error}
      />
    );
  }
  return (
    <Field label={label} hint={hint} error={error}>
      <Input
        size="md"
        className="font-mono"
        required
        aria-required
        aria-invalid={error ? true : undefined}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={36}
        placeholder="00000000-0000-0000-0000-000000000000"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

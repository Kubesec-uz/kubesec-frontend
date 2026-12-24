"use client";

import { ReferencePicker, type Reference } from "@kubesec/content-editor";
import { useMessages, useTranslations } from "next-intl";
import { useId } from "react";

/**
 * Several things chosen from a list (the lessons to know first, the labs that go with a lesson):
 * the chosen ones in their order, each with "remove", and under them the picker that adds one.
 */
export function MultiPicker({
  label,
  addLabel,
  value,
  onChange,
  options,
  max,
}: {
  label: string;
  addLabel: string;
  value: string[];
  onChange: (ids: string[]) => void;
  options: readonly Reference[];
  max: number;
}) {
  const t = useTranslations("contentEditor.meta");
  const texts = useMessages().pages.picker;
  const legend = useId();
  const left = options.filter((option) => !value.includes(option.id));
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend id={legend} className="text-14 text-body mb-2 p-0">
        {label}
      </legend>
      {value.length === 0 ? <p className="text-14 text-muted m-0">{t("noneChosen")}</p> : null}
      <ul aria-labelledby={legend} className="m-0 flex list-none flex-col gap-1.5 p-0 empty:hidden">
        {value.map((id) => {
          const title = options.find((option) => option.id === id)?.title ?? id;
          return (
            <li
              key={id}
              className="border-line bg-base text-14 text-body flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5"
            >
              <span className="min-w-0 wrap-anywhere">{title}</span>
              <button
                type="button"
                aria-label={t("removeChosen", { name: title })}
                onClick={() => onChange(value.filter((chosen) => chosen !== id))}
                className="touch-target text-muted hover:text-danger border-0 bg-transparent px-1"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          );
        })}
      </ul>
      {value.length < max && left.length > 0 ? (
        <ReferencePicker
          // Chosen at once and offered again empty.
          key={value.length}
          label={addLabel}
          value=""
          onChange={(id) => {
            if (id) onChange([...value, id]);
          }}
          options={left}
          texts={texts}
        />
      ) : null}
    </fieldset>
  );
}

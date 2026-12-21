"use client";

import { Badge, Button, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { SOURCE_LANG } from "@/components/content";
import { outlineButton } from "@/lib/buttons";
import { OPTIONS, withoutOption, type Question } from "@/lib/question";

/**
 * A question with one right answer, as in AdminExams.dc.html: the radio in front of an option
 * makes it the right one (green border and "To'g'ri javob"). The quiz of a lesson uses it too.
 */
export function QuestionFields({
  value,
  onChange,
}: {
  value: Question;
  onChange: (changed: Partial<Question>) => void;
}) {
  const t = useTranslations("question");
  const name = useId();
  return (
    <>
      <Field label={t("text")}>
        <Textarea
          lang={SOURCE_LANG}
          rows={3}
          required
          maxLength={2000}
          value={value.text}
          onChange={(event) => onChange({ text: event.target.value })}
        />
      </Field>
      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="visually-hidden">{t("correctLegend")}</legend>
        {value.options.map((option, i) => (
          <div
            key={i}
            className="group rounded-input border-line-strong bg-base text-15 text-fg has-[:checked]:border-green-light flex flex-wrap items-center gap-3 border px-3.5 py-2"
          >
            <input
              type="radio"
              name={name}
              required
              aria-label={t("markCorrect", { n: i + 1 })}
              checked={value.correct === i}
              onChange={() => onChange({ correct: i })}
              className="border-line-stronger checked:border-green-light checked:bg-green-light box-content size-4 shrink-0 cursor-pointer appearance-none rounded-full border-2"
            />
            <Input
              lang={SOURCE_LANG}
              size="md"
              required
              maxLength={500}
              aria-label={t("option", { n: i + 1 })}
              value={option}
              onChange={(event) =>
                onChange({
                  options: value.options.map((old, j) => (i === j ? event.target.value : old)),
                })
              }
              className="min-w-0 flex-[1_1_200px]"
            />
            <Badge tone="green" className="hidden group-has-[:checked]:inline-flex">
              {t("correct")}
            </Badge>
            {value.options.length > OPTIONS.min ? (
              <button
                type="button"
                aria-label={t("removeOption", { n: i + 1 })}
                className="touch-target text-18 text-subtle hover:text-fg px-1"
                onClick={() => onChange(withoutOption(value, i))}
              >
                ×
              </button>
            ) : null}
          </div>
        ))}
      </fieldset>
      <Field label={t("hint")} hint={t("hintHint")}>
        <Input
          lang={SOURCE_LANG}
          size="md"
          maxLength={2000}
          value={value.hint}
          onChange={(event) => onChange({ hint: event.target.value })}
        />
      </Field>
      {value.options.length < OPTIONS.max ? (
        <Button
          type="button"
          {...outlineButton}
          className="self-start px-[22px]"
          onClick={() => onChange({ options: [...value.options, ""] })}
        >
          {t("addOption")}
        </Button>
      ) : null}
    </>
  );
}

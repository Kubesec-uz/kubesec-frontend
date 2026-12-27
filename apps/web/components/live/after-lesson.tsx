"use client";

import type { Schemas } from "@kubesec/api-client";
import { Field, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

type After = Schemas["VideoAfterLesson"];
const CHOICES: After[] = ["private", "unlisted"];

/**
 * What a YouTube lesson's recording becomes after the lesson, and what that means for students.
 * The empty value is the platform's setting (`fallback`; `null` when it could not be read).
 */
export function AfterLessonField({
  fallback,
  value,
  disabled,
  onChange,
}: {
  fallback: After | null;
  value: After | null;
  disabled?: boolean;
  onChange: (value: After | null) => void;
}) {
  const t = useTranslations("liveVideo");
  const effective = value ?? fallback;
  return (
    <Field
      label={t("after")}
      hint={
        <>
          {effective ? `${t(`meaning.${effective}`)} ` : null}
          {t(value ? "source.lesson" : "source.default")}
        </>
      }
    >
      <Select
        name="videoAfterLesson"
        value={value ?? ""}
        disabled={disabled}
        onChange={({ target }) =>
          onChange(CHOICES.find((choice) => choice === target.value) ?? null)
        }
      >
        <option value="">
          {fallback
            ? t("option.inherit", { value: t(`privacy.${fallback}`) })
            : t("option.inheritUnknown")}
        </option>
        {CHOICES.map((choice) => (
          <option key={choice} value={choice}>
            {t(`privacy.${choice}`)}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** The field of a form that plans a lesson: nothing chosen yet. */
export function AfterLessonChoice({ fallback }: { fallback: After | null }) {
  const [value, setValue] = useState<After | null>(null);
  return <AfterLessonField fallback={fallback} value={value} onChange={setValue} />;
}

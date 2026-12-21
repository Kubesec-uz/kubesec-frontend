"use client";

import type { Schemas } from "@kubesec/api-client";
import { Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { number, text } from "@/lib/form";

/** Name, time limit, pass mark and attempts of an exam. */
export function ExamFields({
  title,
  settings,
}: {
  title?: string;
  settings?: Schemas["ExamSettings"];
}) {
  const t = useTranslations("examBuilder");
  return (
    <>
      <Field label={t("fields.title")}>
        <Input
          lang={SOURCE_LANG}
          size="md"
          name="title"
          required
          maxLength={200}
          defaultValue={title}
        />
      </Field>
      <div className="flex flex-wrap gap-3.5">
        <Field label={t("fields.timeLimit")} className="flex-[1_1_220px]">
          <Input
            size="md"
            type="number"
            name="minutes"
            required
            min={1}
            max={1440}
            // The API keeps seconds; a limit that is no whole minute stays as it is.
            step="any"
            defaultValue={settings ? settings.timeLimitSeconds / 60 : 90}
          />
        </Field>
        <Field label={t("fields.passMark")} className="flex-[1_1_220px]">
          <Input
            size="md"
            type="number"
            name="passMark"
            required
            min={1}
            max={100}
            defaultValue={settings?.passMark ?? 70}
          />
        </Field>
        <Field label={t("fields.attempts")} hint={t("hints.attempts")} className="flex-[1_1_220px]">
          <Input
            size="md"
            type="number"
            name="attempts"
            min={1}
            max={1000}
            defaultValue={settings ? (settings.attemptsAllowed ?? "") : 3}
          />
        </Field>
      </div>
    </>
  );
}

export const examOf = (form: FormData) => ({
  title: text(form, "title"),
  timeLimitSeconds: Math.round((number(form, "minutes") ?? 0) * 60),
  passMark: number(form, "passMark") ?? 0,
  /** Empty: any number of attempts. */
  attemptsAllowed: number(form, "attempts"),
});

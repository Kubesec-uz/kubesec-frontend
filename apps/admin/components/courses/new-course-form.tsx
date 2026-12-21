"use client";

import { Button, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { SelectField } from "@/components/forms/select-field";
import { createCourse } from "@/lib/actions/courses";
import { text } from "@/lib/form";
import { COURSE_TAGS, pick, PLANS } from "@/lib/options";
import { LEVELS } from "@/lib/tones";

/** The first step of a course: what the API needs for a draft. The editor has the rest. */
export function NewCourseForm() {
  const t = useTranslations("courseEditor");
  const tc = useTranslations("courses");
  return (
    <ActionForm
      save={(form) =>
        createCourse({
          title: text(form, "title"),
          code: text(form, "code").toUpperCase(),
          level: Number(text(form, "level")),
          plan: pick(PLANS, text(form, "plan")),
          tag: pick(COURSE_TAGS, text(form, "tag")),
          description: text(form, "description"),
        })
      }
    >
      {(pending) => (
        <>
          <Field label={t("fields.name")}>
            <Input lang={SOURCE_LANG} size="md" name="title" required maxLength={200} />
          </Field>
          <div className="flex flex-wrap gap-3.5">
            <CodeField className="flex-[1_1_220px]" />
            <SelectField
              name="level"
              label={t("fields.level")}
              options={LEVELS}
              optionLabel={(level) => tc(`level.${level}`)}
              className="flex-[1_1_220px]"
            />
            <SelectField
              name="plan"
              label={t("fields.plan")}
              options={PLANS}
              optionLabel={(plan) => tc(`plan.${plan}`)}
              className="flex-[1_1_220px]"
            />
            <SelectField
              name="tag"
              label={t("fields.tag")}
              options={COURSE_TAGS}
              optionLabel={(tag) => tc(`tag.${tag}`)}
              className="flex-[1_1_220px]"
            />
          </div>
          <Field label={t("fields.description")}>
            <Textarea lang={SOURCE_LANG} name="description" rows={6} maxLength={20_000} />
          </Field>
          <Button type="submit" loading={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

export function CodeField({
  defaultValue,
  className,
}: {
  defaultValue?: string;
  className?: string;
}) {
  const t = useTranslations("courseEditor");
  return (
    <Field label={t("fields.code")} hint={t("hints.code")} className={className}>
      <Input
        size="md"
        name="code"
        required
        maxLength={20}
        pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
        title={t("hints.code")}
        defaultValue={defaultValue}
        autoComplete="off"
      />
    </Field>
  );
}

"use client";

import { Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { SelectField } from "@/components/forms/select-field";
import { createLesson } from "@/lib/actions/courses";
import { text } from "@/lib/form";
import { LESSON_KINDS, pick } from "@/lib/options";

/** A lesson's title and kind; its content is written in the editor that opens next. */
export function NewLessonForm({ course, module: moduleId }: { course: string; module: string }) {
  const t = useTranslations("lessonEditor");
  const te = useTranslations("courseEditor");
  return (
    <ActionForm
      save={(form) =>
        createLesson(course, moduleId, text(form, "title"), pick(LESSON_KINDS, text(form, "kind")))
      }
    >
      {(pending) => (
        <>
          <Field label={t("fields.title")}>
            <Input lang={SOURCE_LANG} size="md" name="title" required maxLength={200} />
          </Field>
          <SelectField
            name="kind"
            label={t("fields.kind")}
            hint={t("hints.kind")}
            options={LESSON_KINDS}
            optionLabel={(kind) => te(`kind.${kind}`)}
          />
          <Button type="submit" loading={pending} className="self-start">
            {t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

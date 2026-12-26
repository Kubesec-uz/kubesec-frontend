"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import type { Reference } from "@kubesec/content-editor";
import { Button, Field, Input, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { FormError } from "@/components/form-error";
import { createLesson } from "@/lib/actions/teach";
import { CONTENT_LANG } from "@/lib/content-lang";

/**
 * A new lesson at the end of a module of a course the teacher teaches: a text lesson, or a
 * visual lesson that shows one of the teacher's visual lessons (backend D-253). It is a draft:
 * learners do not see it until an administrator publishes its Uzbek text.
 */
export function NewLessonForm({
  courseId,
  modules,
  visuals,
}: {
  courseId: string;
  modules: Reference[];
  visuals: Reference[];
}) {
  const t = useTranslations("teach.content.create");
  const tp = useTranslations("teach.editor.problems");
  const [result, action, pending] = useActionState(
    createLesson.bind(null, courseId),
    null as ActionResult | null,
  );
  const [kind, setKind] = useState<"text" | "visual">("text");
  // Kept here: React empties a form's own fields after its action, and a refused form (an
  // address that is taken) must still hold what was typed.
  const [values, setValues] = useState({
    moduleId: modules[0]?.id ?? "",
    title: "",
    slug: "",
    visualId: visuals[0]?.id ?? "",
  });
  const set = (name: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((old) => ({ ...old, [name]: event.target.value }));
  const failed = result && !result.ok ? result : null;
  const bad = (field: string) => failed?.fields?.some((name) => name.replace(/^\//, "") === field);
  const taken = failed?.code === "slug-taken";
  return (
    <form action={action} noValidate className="flex max-w-[560px] flex-col gap-3.5">
      <Field label={t("module")}>
        <Select name="moduleId" required value={values.moduleId} onChange={set("moduleId")}>
          {modules.map((part) => (
            <option key={part.id} lang={CONTENT_LANG} value={part.id}>
              {part.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("name")} error={bad("title") ? tp("required") : undefined}>
        <Input
          name="title"
          size="md"
          lang="uz"
          required
          aria-required
          maxLength={200}
          value={values.title}
          onChange={set("title")}
        />
      </Field>
      <Field label={t("kind")}>
        <Select
          name="kind"
          value={kind}
          onChange={(event) => setKind(event.target.value === "visual" ? "visual" : "text")}
        >
          <option value="text">{t("kindText")}</option>
          <option value="visual" disabled={visuals.length === 0}>
            {t("kindVisual")}
          </option>
        </Select>
      </Field>
      {visuals.length === 0 ? <p className="text-13 text-subtle m-0">{t("noVisuals")}</p> : null}
      {kind === "visual" ? (
        <Field label={t("visual")}>
          <Select name="visualId" required value={values.visualId} onChange={set("visualId")}>
            {visuals.map((visual) => (
              <option key={visual.id} lang={CONTENT_LANG} value={visual.id}>
                {visual.title}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <Field
        label={t("slug")}
        hint={t("slugHint")}
        error={taken ? t("slugTaken") : bad("slug") ? t("slugHint") : undefined}
      >
        <Input
          name="slug"
          size="md"
          className="font-mono"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={120}
          value={values.slug}
          onChange={set("slug")}
        />
      </Field>
      {taken ? null : <FormError result={result} />}
      <Button type="submit" size="md" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}

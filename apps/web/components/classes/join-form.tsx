"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { joinByCode } from "@/lib/actions/classroom";

/** "Sinfga qo'shilish": the teacher's code. */
export function JoinForm() {
  const t = useTranslations("classes.join");
  const [result, action, pending] = useActionState(joinByCode, null as ActionResult | null);
  return (
    <form action={action} className="flex flex-col gap-3.5">
      <Field label={t("label")}>
        <Input
          name="code"
          required
          maxLength={16}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={t("placeholder")}
          className="font-mono tracking-[0.12em] uppercase"
        />
      </Field>
      <FormError result={result} />
      <Button type="submit" size="md" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}

"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { FormError } from "@/components/form-error";
import { postAnnouncement } from "@/lib/actions/classroom";

/** The teacher's composer: "Sinfga savol yoki izoh yozing…". */
export function AnnouncementForm({ classId }: { classId: string }) {
  const t = useTranslations("classes.announce");
  const [result, action, pending] = useActionState(
    postAnnouncement.bind(null, classId),
    null as ActionResult | null,
  );
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (result?.ok) form.current?.reset();
  }, [result]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <Field label={t("label")}>
        <Textarea name="body" required maxLength={2000} placeholder={t("placeholder")} />
      </Field>
      <FormError result={result} />
      <Button type="submit" size="md" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}

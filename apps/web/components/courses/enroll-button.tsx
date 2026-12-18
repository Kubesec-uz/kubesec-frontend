"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";

/** "Kursga yozilish": enrols the learner and opens the first lesson that is not done. */
export function EnrollButton({ action }: { action: () => Promise<ActionResult> }) {
  const t = useTranslations("courseDetail");
  const [result, submit, pending] = useActionState(action, null as ActionResult | null);
  return (
    <form action={submit} className="flex flex-col gap-2.5">
      {/* size="block": 14px padding + the 1px transparent border = the design's 15px. */}
      <Button type="submit" size="block" loading={pending} loadingText={t("enrollPending")}>
        {t("enroll")}
      </Button>
      <FormError result={result} />
    </form>
  );
}

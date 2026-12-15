"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";

/** "Kursga yozilish": enrols the learner and opens the first lesson that is not done. */
export function EnrollButton({ action }: { action: () => Promise<ActionResult> }) {
  const t = useTranslations("courseDetail");
  const [result, submit, pending] = useActionState(action, null as ActionResult | null);
  return (
    <form action={submit} className="flex flex-col gap-2.5">
      <button
        type="submit"
        disabled={pending}
        className="rounded-pill bg-gradient-cta text-16 p-[15px] text-center text-base font-semibold hover:text-base hover:brightness-110 disabled:opacity-70"
      >
        {pending ? t("enrollPending") : t("enroll")}
      </button>
      <FormError result={result} />
    </form>
  );
}

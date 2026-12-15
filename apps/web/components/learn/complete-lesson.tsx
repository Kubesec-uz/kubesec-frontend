"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";

/** "Darsni tugatdim" under a video or a text. */
export function CompleteLesson({
  action,
  done,
}: {
  action: () => Promise<ActionResult>;
  done: boolean;
}) {
  const t = useTranslations("lesson");
  const [result, submit, pending] = useActionState(action, null as ActionResult | null);
  return (
    <div role="status" className="flex flex-wrap items-center gap-3">
      {done ? (
        <span className="text-15 text-green-light font-semibold">{t("completed")}</span>
      ) : (
        <form action={submit}>
          <Button type="submit" variant="success" size="md" disabled={pending}>
            {t("complete")}
          </Button>
        </form>
      )}
      <FormError result={result} />
    </div>
  );
}

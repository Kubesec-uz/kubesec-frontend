"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { joinByCode } from "@/lib/actions/classroom";

/** "Qo'shilish" on the invite page: the code comes from the link. */
export function JoinInvite({ code }: { code: string }) {
  const t = useTranslations("classes.invitePage");
  const [result, action, pending] = useActionState(joinByCode, null as ActionResult | null);
  return (
    <form action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="code" value={code} />
      <FormError result={result} />
      <Button type="submit" loading={pending}>
        {t("join")}
      </Button>
    </form>
  );
}

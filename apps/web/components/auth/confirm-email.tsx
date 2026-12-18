"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { resendVerification } from "@/lib/actions/account";

/**
 * "Confirm your e-mail": the message was sent after registration; the button sends it again.
 * `reason` says why the screen is shown (labs need a confirmed address).
 */
export function ConfirmEmail({ email, reason }: { email?: string | null; reason: "lab" | "page" }) {
  const t = useTranslations("confirmEmail");
  const [result, resend, pending] = useActionState(
    async (): Promise<ActionResult> => resendVerification(),
    null as ActionResult | null,
  );
  const status = !result
    ? null
    : result.ok
      ? "sent"
      : result.error === "conflict"
        ? "confirmed"
        : result.error === "rateLimited"
          ? "wait"
          : "failed";

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-heading text-30 text-fg m-0 font-bold">{t(`title.${reason}`)}</h1>
      <p className="text-15 text-subtle m-0 leading-[1.6]">
        {email ? t("textWithEmail", { email }) : t("text")}
      </p>
      <form action={resend}>
        <Button type="submit" size="xl" disabled={pending} className="w-full py-[14px]">
          {t("resend")}
        </Button>
      </form>
      {status ? (
        <p
          role={status === "failed" || status === "wait" ? "alert" : "status"}
          className={
            status === "failed" || status === "wait"
              ? "text-14 text-warning m-0 leading-[1.5]"
              : "text-14 text-green m-0 leading-[1.5]"
          }
        >
          {t(`status.${status}`)}
        </p>
      ) : null}
      <p className="text-14 text-subtle m-0 leading-[1.5]">{t("afterwards")}</p>
    </div>
  );
}

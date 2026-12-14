"use client";

import { Button, Field, Input, OtpInput } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { resendCodeAction, resetPasswordAction } from "@/lib/auth-actions";
import { routes } from "@/lib/navigation";

/** Auth.dc.html "verify" state: 6-digit code and a new password. */
export function VerifyForm() {
  const t = useTranslations("auth");
  const [code, setCode] = useState("");
  return (
    <form action={resetPasswordAction} className="flex flex-col gap-5">
      <Link
        href={routes.forgotPassword}
        className="text-14 text-subtle hover:text-body flex min-h-11 items-center self-start"
      >
        {t("back")}
      </Link>
      <h1 className="font-heading text-30 text-fg m-0 font-bold">{t("verifyTitle")}</h1>
      <p className="text-15 text-subtle m-0 leading-[1.6]">{t("verifyText")}</p>
      <OtpInput value={code} onChange={setCode} name="code" digitLabel={t("codeDigit")} />
      <Field label={t("newPassword")}>
        <Input tone="card" type="password" name="password" autoComplete="new-password" />
      </Field>
      <Button type="submit" size="xl" className="w-full py-[14px]">
        {t("updatePassword")}
      </Button>
      <p className="text-14 text-subtle m-0">
        {t("noCode")}{" "}
        <button
          type="submit"
          formAction={resendCodeAction}
          className="touch-target text-accent hover:text-accent-hover"
        >
          {t("resend")}
        </button>
      </p>
    </form>
  );
}

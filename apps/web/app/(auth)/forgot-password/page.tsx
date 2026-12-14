import { Button, Field, Input } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { requestCodeAction } from "@/lib/auth-actions";
import { routes } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("forgotTitle") };
}

/** Auth.dc.html "forgot" state. */
export default async function ForgotPasswordPage() {
  const t = await getTranslations("auth");
  return (
    <form action={requestCodeAction} className="flex flex-col gap-5">
      <Link
        href={routes.login}
        className="text-14 text-subtle hover:text-body flex min-h-11 items-center self-start"
      >
        {t("backToLogin")}
      </Link>
      <h1 className="font-heading text-30 text-fg m-0 font-bold">{t("forgotTitle")}</h1>
      <p className="text-15 text-subtle m-0 leading-[1.6]">{t("forgotText")}</p>
      <Field label={t("email")}>
        <Input
          tone="card"
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
        />
      </Field>
      <Button type="submit" size="xl" className="min-h-[52px] w-full py-0">
        {t("sendCode")}
      </Button>
    </form>
  );
}

import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/auth";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { loginHref, routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("confirmEmail");
  return { title: t("title.page") };
}

/**
 * Auth.dc.html "verify" state as "check your e-mail": the address is confirmed by a link, not by
 * a 6-digit code (docs/decisions.md).
 */
export default async function VerifyPage() {
  const user = await getSessionUser();
  if (!user) redirect({ href: loginHref(routes.verify), locale: await getLocale() });
  return <ConfirmEmail email={user.email} reason="page" />;
}

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { passwordResetUrl } from "@/lib/account";
import { routes } from "@/lib/routes";

/**
 * "Parolni tiklash" is a themed page of the identity server (apps/auth-theme): it asks for the
 * e-mail and sends the link. This address only leads there.
 */
export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  redirect({ href: passwordResetUrl(locale) ?? `${routes.login}?error=Configuration`, locale });
}

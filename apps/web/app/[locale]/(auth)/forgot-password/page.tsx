import { redirect } from "next/navigation";
import { passwordResetUrl } from "@/lib/account";
import { routes } from "@/lib/routes";

/**
 * "Parolni tiklash" is a themed page of the identity server (apps/auth-theme): it asks for the
 * e-mail and sends the link. This address only leads there.
 */
export default function ForgotPasswordPage() {
  redirect(passwordResetUrl() ?? `${routes.login}?error=Configuration`);
}

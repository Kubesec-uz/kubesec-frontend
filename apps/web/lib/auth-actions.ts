"use server";

import { safeRedirect } from "@kubesec/auth/tokens";
import { redirect } from "next/navigation";
import { authConfigured, signIn, signOut } from "@/auth";
import { passwordResetUrl } from "@/lib/account";
import { routes } from "@/lib/routes";

/**
 * Sign-in goes through Keycloak (OIDC redirect with PKCE): the email is passed as a login hint
 * and the password is entered on Keycloak's own page. Afterwards the learner is back on the page
 * that asked for the sign-in.
 */
async function keycloak(form: FormData, params: Record<string, string>) {
  if (!authConfigured) redirect(`${routes.login}?error=Configuration`);
  const redirectTo = safeRedirect(text(form, "callbackUrl"), routes.learn);
  await signIn("keycloak", { redirectTo }, params);
}

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function loginAction(form: FormData) {
  const hint = text(form, "email");
  await keycloak(form, hint ? { login_hint: hint } : {});
}

export async function registerAction(form: FormData) {
  const hint = text(form, "email");
  await keycloak(form, { prompt: "create", ...(hint ? { login_hint: hint } : {}) });
}

/** "GitHub orqali" / "Telegram orqali": Keycloak identity-provider brokering. */
export async function identityProviderAction(provider: "github" | "telegram", form: FormData) {
  await keycloak(form, { kc_idp_hint: provider });
}

/** Ends the session here and in Keycloak. */
export async function signOutAction() {
  await signOut({ redirectTo: routes.home });
}

/** "Parolni tiklash": Keycloak's own page asks for the email and mails the link. */
export async function openPasswordResetAction() {
  redirect(passwordResetUrl() ?? `${routes.login}?error=Configuration`);
}

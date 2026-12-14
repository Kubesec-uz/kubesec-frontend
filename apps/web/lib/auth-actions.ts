"use server";

import { redirect } from "next/navigation";
import { authConfigured, signIn } from "@/auth";
import { routes } from "@/lib/navigation";

/**
 * Sign-in goes through Keycloak (OIDC redirect): the email is passed as a login hint and the
 * password is entered on Keycloak's own page. Without Keycloak configured (local stub) the
 * forms continue to the dashboard route so the flow can be clicked through.
 */
async function keycloak(params: Record<string, string>) {
  if (!authConfigured) redirect(routes.learn);
  await signIn("keycloak", { redirectTo: routes.learn }, params);
}

function email(formData: FormData) {
  const value = formData.get("email");
  return typeof value === "string" ? value.trim() : "";
}

export async function loginAction(formData: FormData) {
  const hint = email(formData);
  await keycloak(hint ? { login_hint: hint } : {});
}

export async function registerAction(formData: FormData) {
  const hint = email(formData);
  await keycloak({ prompt: "create", ...(hint ? { login_hint: hint } : {}) });
}

/** "GitHub orqali" / "Telegram orqali": Keycloak identity-provider brokering. */
export async function identityProviderAction(provider: "github" | "telegram") {
  await keycloak({ kc_idp_hint: provider });
}

/** Password reset UI (design): request a code, then enter it. API pending. */
export async function requestCodeAction() {
  redirect(routes.verify);
}

export async function resetPasswordAction() {
  redirect(routes.login);
}

export async function resendCodeAction() {}

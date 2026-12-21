"use server";

import { safeRedirect } from "@kubesec/auth/tokens";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { authConfigured, signIn, signOut } from "@/auth";
import { routes } from "@/lib/navigation";

/**
 * Sign-in on the sign-in page (OIDC redirect with PKCE), then back to the page asked for. The page
 * opens in the admin's language (`ui_locales`, D-19.1).
 */
export async function signInAction(form: FormData) {
  if (!authConfigured) redirect(`${routes.signIn}?error=Configuration`);
  const back = form.get("callbackUrl");
  const redirectTo = safeRedirect(typeof back === "string" ? back : "", routes.overview);
  await signIn("keycloak", { redirectTo }, { ui_locales: await getLocale() });
}

/** Ends the session here and on the sign-in server. */
export async function signOutAction() {
  await signOut({ redirectTo: routes.signIn });
}

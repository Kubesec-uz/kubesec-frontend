"use server";

import { safeRedirect } from "@kubesec/auth/tokens";
import { redirect } from "next/navigation";
import { authConfigured, signIn, signOut } from "@/auth";
import { routes } from "@/lib/navigation";

/** Sign-in on Keycloak's page (OIDC redirect with PKCE), then back to the page asked for. */
export async function signInAction(form: FormData) {
  if (!authConfigured) redirect(`${routes.signIn}?error=Configuration`);
  const back = form.get("callbackUrl");
  const redirectTo = safeRedirect(typeof back === "string" ? back : "", routes.overview);
  await signIn("keycloak", { redirectTo });
}

/** Ends the session here and in Keycloak. */
export async function signOutAction() {
  await signOut({ redirectTo: routes.signIn });
}

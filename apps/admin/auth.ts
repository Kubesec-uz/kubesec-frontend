import "server-only";
import { createAuth } from "@kubesec/auth";
import { browserLocale, readProfileLocale, rememberLocale } from "@/lib/locale";

/**
 * After signing in, the cookie takes the profile's language (D-19.20), so the sign-in page shows it
 * after signing out too. The callback is a Route Handler, where cookies can be written. A profile
 * that does not exist yet starts with the language of the sign-in page.
 */
async function followProfileLocale(token: string) {
  const locale = await readProfileLocale(token, await browserLocale());
  if (locale) await rememberLocale(locale);
}

/** Sign-in with Keycloak (see .env.example and packages/auth). */
export const {
  handlers,
  signIn,
  signOut,
  sessionProxy,
  authConfigured,
  getAccessToken,
  getSessionUser,
} = createAuth({ pages: { signIn: "/signin", error: "/signin" }, onSignIn: followProfileLocale });

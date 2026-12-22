import "server-only";
import { createAuth } from "@kubesec/auth";
import { createApiClient, unwrap } from "@kubesec/api-client";
import { tokenLocale } from "@kubesec/auth/tokens";
import { rememberLocaleOffer, rememberProfileLocale, visitorLocale } from "@/i18n/profile-locale";

/**
 * core-api creates a learner's profile, and sends the "confirm your e-mail" message, at their
 * first authenticated request. Asking for the profile right after signing in only makes that
 * happen at once; core-api does not depend on it (docs/decisions.md).
 *
 * The request carries the language of the page the visitor signed in from, so a new profile
 * starts in it (backend D-198). The profile's language is then kept in a cookie for proxy.ts,
 * which sends `/` there first (D-19.12). A language picked on the sign-in page that the profile
 * does not have is offered, not applied (D-19.50).
 */
async function openProfile(token: string) {
  const api = createApiClient({
    baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
    token,
    locale: await visitorLocale(),
  });
  await unwrap(api.GET("/api/v1/me"));
  const { locale } = await unwrap(api.GET("/api/v1/me/settings"));
  await rememberProfileLocale(locale);
  await rememberLocaleOffer(locale, tokenLocale(token));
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
} = createAuth({ pages: { signIn: "/login", error: "/login" }, onSignIn: openProfile });

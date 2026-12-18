import "server-only";
import { createAuth } from "@kubesec/auth";
import { createApiClient, unwrap } from "@kubesec/api-client";

/**
 * core-api creates a learner's profile, and sends the "confirm your e-mail" message, at their
 * first authenticated request. Asking for the profile right after signing in only makes that
 * happen at once; core-api does not depend on it (docs/decisions.md).
 */
async function openProfile(token: string) {
  const api = createApiClient({
    baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
    token,
  });
  await unwrap(api.GET("/api/v1/me"));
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

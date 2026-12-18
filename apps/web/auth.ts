import "server-only";
import { createAuth } from "@kubesec/auth";
import { createApiClient, unwrap } from "@kubesec/api-client";

/**
 * core-api creates a learner's profile at their first request to it, and only then sends the
 * "confirm your e-mail" message. Asking for the profile right after signing in makes that happen
 * at registration, whatever page the learner lands on (docs/decisions.md).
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

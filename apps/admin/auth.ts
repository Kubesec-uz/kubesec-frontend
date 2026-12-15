import "server-only";
import { createAuth } from "@kubesec/auth";

/** Sign-in with Keycloak (see .env.example and packages/auth). */
export const {
  handlers,
  signIn,
  signOut,
  sessionProxy,
  authConfigured,
  getAccessToken,
  getSessionUser,
} = createAuth({ pages: { signIn: "/signin", error: "/signin" } });

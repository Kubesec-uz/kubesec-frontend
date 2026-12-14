import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";

/**
 * Auth.js with Keycloak (stub). Configuration comes only from the environment
 * (see .env.example): AUTH_SECRET, AUTH_KEYCLOAK_ID, AUTH_KEYCLOAK_SECRET, AUTH_KEYCLOAK_ISSUER.
 * Credentials are entered on Keycloak; the designed forms start the redirect.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Keycloak],
  pages: { signIn: "/login", error: "/login" },
});

/** True when the environment provides what Auth.js needs to talk to Keycloak. */
export const authConfigured = Boolean(
  process.env.AUTH_SECRET && process.env.AUTH_KEYCLOAK_ID && process.env.AUTH_KEYCLOAK_ISSUER,
);

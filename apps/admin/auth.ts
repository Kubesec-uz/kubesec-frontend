import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";
import { realmRoles } from "@/lib/auth-utils";

declare module "next-auth" {
  interface Session {
    /** Keycloak realm roles of the signed-in user. */
    roles: string[];
  }
}

/**
 * Auth.js with Keycloak (stub), like the web app. Configuration comes only from the environment
 * (see .env.example). The token comes straight from Keycloak's token endpoint, so its roles are
 * read without verifying the signature again.
 */
export const { handlers, auth, signIn } = NextAuth({
  providers: [Keycloak],
  pages: { signIn: "/signin" },
  callbacks: {
    jwt({ token, account }) {
      if (account?.access_token) token.roles = realmRoles(account.access_token);
      return token;
    },
    session({ session, token }) {
      session.roles = Array.isArray(token.roles) ? (token.roles as string[]) : [];
      return session;
    },
  },
});

/** True when the environment provides what Auth.js needs to talk to Keycloak. */
export const authConfigured = Boolean(
  process.env.AUTH_SECRET && process.env.AUTH_KEYCLOAK_ID && process.env.AUTH_KEYCLOAK_ISSUER,
);

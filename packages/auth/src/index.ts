import "server-only";
import { headers } from "next/headers";
import NextAuth, { type NextAuthConfig } from "next-auth";
import { getToken } from "next-auth/jwt";
import Keycloak from "next-auth/providers/keycloak";
import { cache } from "react";
import {
  endSession,
  initialsOf,
  realmRoles,
  tokensOf,
  validTokens,
  type KeycloakClient,
  type TokenSet,
} from "./tokens";

declare module "next-auth/jwt" {
  interface JWT {
    tokens?: TokenSet;
  }
}

export type SessionUser = {
  name?: string | null;
  email?: string | null;
  initials: string;
  /** Realm roles from the access token. */
  roles: string[];
};

/** What the environment says about Keycloak; `null` when sign-in is not set up. */
function keycloakFromEnv(): KeycloakClient | null {
  const {
    AUTH_SECRET,
    AUTH_KEYCLOAK_ISSUER: issuer,
    AUTH_KEYCLOAK_ID: clientId,
    AUTH_KEYCLOAK_SECRET,
  } = process.env;
  if (!AUTH_SECRET || !issuer || !clientId) return null;
  return { issuer, clientId, clientSecret: AUTH_KEYCLOAK_SECRET || undefined };
}

/**
 * Sign-in with Keycloak for both apps: authorization code with PKCE and `state`, a public client
 * when there is no AUTH_KEYCLOAK_SECRET. Configuration comes only from the environment.
 *
 * The tokens stay in the encrypted session cookie. They are not part of the Auth.js session,
 * because the browser can read that at `/api/auth/session`; `getAccessToken` decrypts the cookie
 * on the server instead. `auth` in `proxy.ts` stores refreshed tokens back into the cookie.
 */
export function createAuth({ pages }: { pages: NextAuthConfig["pages"] }) {
  const keycloak = keycloakFromEnv();

  const { handlers, auth, signIn, signOut } = NextAuth({
    providers: [
      Keycloak({
        checks: ["pkce", "state"],
        ...(keycloak?.clientSecret ? {} : { client: { token_endpoint_auth_method: "none" } }),
      }),
    ],
    pages,
    callbacks: {
      async jwt({ token, account }) {
        if (account) return { ...token, tokens: tokensOf(account) };
        if (!token.tokens || !keycloak) return null;
        try {
          const tokens = await validTokens(keycloak, token.tokens);
          return tokens ? { ...token, tokens } : null;
        } catch {
          // Keycloak is down: keep the session, the next request tries again.
          return token;
        }
      },
    },
    events: {
      async signOut(message) {
        const tokens = "token" in message ? message.token?.tokens : undefined;
        if (tokens && keycloak) await endSession(keycloak, tokens).catch(() => undefined);
      },
    },
  });

  /** The session cookie's content, with tokens that are valid now. `null` when signed out. */
  const getSession = cache(async () => {
    if (!keycloak) return null;
    const req = { headers: await headers() };
    const secret = process.env.AUTH_SECRET;
    const token =
      (await getToken({ req, secret, secureCookie: true })) ??
      (await getToken({ req, secret, secureCookie: false }));
    if (!token?.tokens) return null;
    const tokens = await validTokens(keycloak, token.tokens);
    return tokens ? { name: token.name, email: token.email, tokens } : null;
  });

  return {
    handlers,
    auth,
    signIn,
    signOut,
    /** True when the environment provides what sign-in needs. */
    authConfigured: keycloak !== null,
    /** The access token for core-api, or `null` when signed out. */
    getAccessToken: async () => (await getSession())?.tokens.accessToken ?? null,
    /** The signed-in user, or `null`. */
    getSessionUser: async (): Promise<SessionUser | null> => {
      const session = await getSession();
      if (!session) return null;
      const { name, email, tokens } = session;
      return {
        name,
        email,
        initials: initialsOf(name, email),
        roles: realmRoles(tokens.accessToken),
      };
    },
  };
}

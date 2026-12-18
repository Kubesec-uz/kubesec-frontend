import "server-only";
import { headers } from "next/headers";
import type { NextRequest } from "next/server";
import NextAuth, { type NextAuthConfig } from "next-auth";
import { getToken } from "next-auth/jwt";
import Keycloak from "next-auth/providers/keycloak";
import { cache } from "react";
import {
  endSession,
  initialsOf,
  isFresh,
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
 * on the server instead. `sessionProxy` stores refreshed tokens back into the cookie.
 */
export function createAuth({
  pages,
  onSignIn,
}: {
  pages: NextAuthConfig["pages"];
  /**
   * Runs once after every sign-in, with the new access token, before the user is sent on. Its
   * errors are logged and do not stop the sign-in.
   */
  onSignIn?: (accessToken: string) => Promise<void>;
}) {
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
        if (account) {
          const tokens = tokensOf(account);
          if (tokens && onSignIn) {
            await onSignIn(tokens.accessToken).catch((error: unknown) => {
              console.error("after sign-in:", error instanceof Error ? error.message : error);
            });
          }
          return { ...token, tokens };
        }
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

  /** Decrypts the session cookie (its name depends on http or https). */
  async function readCookie(from: Headers) {
    const req = { headers: from };
    const secret = process.env.AUTH_SECRET;
    return (
      (await getToken({ req, secret, secureCookie: true })) ??
      (await getToken({ req, secret, secureCookie: false }))
    );
  }

  /**
   * For `proxy.ts`: calls `respond` with whether someone is signed in, and stores refreshed tokens
   * in the cookie. Auth.js's own wrapper writes the cookie with every answer; a prefetch that ends
   * just after signing out would then sign the user in again. So it only runs when the tokens have
   * to be refreshed, and not for Server Actions, which can be the sign-out itself.
   */
  function sessionProxy(respond: (request: NextRequest, signedIn: boolean) => Response) {
    const refreshing = auth((request) => respond(request, request.auth !== null));
    return async (request: NextRequest, context: never) => {
      const tokens = keycloak ? (await readCookie(request.headers))?.tokens : undefined;
      if (tokens && !isFresh(tokens) && request.method === "GET") {
        return refreshing(request, context);
      }
      return respond(request, tokens !== undefined);
    };
  }

  /** The session cookie's content, with tokens that are valid now. `null` when signed out. */
  const getSession = cache(async () => {
    if (!keycloak) return null;
    const token = await readCookie(await headers());
    if (!token?.tokens) return null;
    const tokens = await validTokens(keycloak, token.tokens);
    return tokens ? { name: token.name, email: token.email, tokens } : null;
  });

  return {
    handlers,
    signIn,
    signOut,
    sessionProxy,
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

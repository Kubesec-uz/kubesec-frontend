/**
 * Keycloak tokens of a session. They are kept only in the encrypted Auth.js cookie and used only
 * on the server.
 */
export type TokenSet = {
  accessToken: string;
  refreshToken?: string;
  /** End of the access token, in seconds since 1970. */
  expiresAt: number;
};

export type KeycloakClient = {
  issuer: string;
  clientId: string;
  /** Absent for a public client (kubesec-web). */
  clientSecret?: string;
};

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Refresh this many seconds early, so a token does not end while the API checks it. */
const EARLY = 30;
/** Requests that arrive together share one refresh; later ones start a new one. */
const SHARE_MS = 10_000;

const now = () => Math.floor(Date.now() / 1000);

export function isFresh(tokens: TokenSet): boolean {
  return tokens.expiresAt - EARLY > now();
}

/** The tokens of a sign-in (`account` of the Auth.js jwt callback). */
export function tokensOf(account: {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
}): TokenSet | undefined {
  if (!account.access_token) return undefined;
  return {
    accessToken: account.access_token,
    refreshToken: account.refresh_token,
    expiresAt: account.expires_at ?? now(),
  };
}

function form(client: KeycloakClient, fields: Record<string, string>): RequestInit {
  return {
    method: "POST",
    cache: "no-store",
    body: new URLSearchParams({
      client_id: client.clientId,
      ...(client.clientSecret ? { client_secret: client.clientSecret } : {}),
      ...fields,
    }),
  };
}

const endpoint = (client: KeycloakClient, name: "token" | "logout") =>
  `${client.issuer.replace(/\/$/, "")}/protocol/openid-connect/${name}`;

async function refresh(
  client: KeycloakClient,
  tokens: TokenSet,
  refreshToken: string,
  send: Fetch,
): Promise<TokenSet | null> {
  const response = await send(
    endpoint(client, "token"),
    form(client, { grant_type: "refresh_token", refresh_token: refreshToken }),
  );
  if (response.status === 400 || response.status === 401) return null;
  if (!response.ok) throw new Error(`Keycloak answered ${response.status} to a token refresh`);
  const body = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token ?? tokens.refreshToken,
    expiresAt: now() + body.expires_in,
  };
}

const running = new Map<string, Promise<TokenSet | null>>();

/**
 * Tokens that are valid now: the same ones while they last, otherwise refreshed. `null` when the
 * Keycloak session is over. Throws when Keycloak cannot be reached.
 */
export async function validTokens(
  client: KeycloakClient,
  tokens: TokenSet,
  send: Fetch = fetch,
): Promise<TokenSet | null> {
  if (isFresh(tokens)) return tokens;
  const key = tokens.refreshToken;
  if (!key) return null;
  const pending = running.get(key);
  if (pending) return pending;
  const started = refresh(client, tokens, key, send);
  running.set(key, started);
  const forget = () => running.delete(key);
  started.then(() => setTimeout(forget, SHARE_MS).unref(), forget);
  return started;
}

/** Ends the Keycloak session (signing out of the app only would sign in again silently). */
export async function endSession(
  client: KeycloakClient,
  tokens: TokenSet,
  send: Fetch = fetch,
): Promise<void> {
  if (!tokens.refreshToken) return;
  await send(endpoint(client, "logout"), form(client, { refresh_token: tokens.refreshToken }));
}

/**
 * The claims of an access token, unverified: the token came straight from Keycloak's token
 * endpoint, and core-api checks it on every call. `{}` when it cannot be read.
 */
function claimsOf(accessToken: string): Record<string, unknown> {
  try {
    const payload: unknown = JSON.parse(
      Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString(),
    );
    return typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Realm roles from a Keycloak access token (`realm_access.roles`). Empty when absent. */
export function realmRoles(accessToken: string): string[] {
  const access = claimsOf(accessToken).realm_access;
  const roles =
    typeof access === "object" && access !== null && "roles" in access ? access.roles : undefined;
  return Array.isArray(roles) ? roles.filter((r): r is string => typeof r === "string") : [];
}

/**
 * The account's language as Keycloak knows it (the `locale` claim of the `profile` scope): the
 * language picked on the sign-in page, or the one core-api last gave Keycloak. `undefined` when
 * absent.
 */
export function tokenLocale(accessToken: string): string | undefined {
  const locale = claimsOf(accessToken).locale;
  return typeof locale === "string" && locale !== "" ? locale : undefined;
}

/** A same-app path to return to after sign-in; anything else (another origin) becomes `fallback`. */
export function safeRedirect(path: string | null | undefined, fallback = "/"): string {
  return path?.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\")
    ? path
    : fallback;
}

/** "Ali Valiyev" → "AV"; one name gives its first two letters, no name the e-mail's. */
export function initialsOf(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : source.slice(0, 2);
  return letters.toUpperCase();
}

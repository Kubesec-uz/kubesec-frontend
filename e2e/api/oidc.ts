import { createHash, createSign, generateKeyPairSync, randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readBody } from "./http.ts";

/**
 * The part of Keycloak the apps use: authorization code with PKCE, refresh and logout. There is
 * no password page: whoever is named in `login_hint`, or else in the cookie `e2e_user` of this
 * server, is signed in at once. Names that start with "admin" have the kubesec-admin role, names
 * that start with "teacher" the teacher role.
 */
export const USER_COOKIE = "e2e_user";

/**
 * A language picked on the "sign-in page" (this server has none, so a cookie of this server says
 * it): as in Keycloak, it becomes the account's `locale` attribute at sign-in, and the tokens'
 * `locale` claim says the attribute (backend D-199, D-215).
 */
export const PICKED_LOCALE_COOKIE = "e2e_picked_locale";

/** The accounts' `locale` attributes. core-api's fixture sets them as core-api sets Keycloak's. */
const accountLocales = new Map<string, string>();
export const accountLocale = (user: string) => accountLocales.get(user);
export const setAccountLocale = (user: string, locale: string) => {
  accountLocales.set(user, locale);
};

function cookie(request: IncomingMessage, name: string) {
  for (const part of (request.headers.cookie ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const base64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

function sign(claims: Record<string, unknown>) {
  const now = Math.floor(Date.now() / 1000);
  const head = base64({ alg: "RS256", typ: "JWT", kid: "e2e" });
  const body = base64({ iat: now, exp: now + 3600, ...claims });
  const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(privateKey);
  return `${head}.${body}.${signature.toString("base64url")}`;
}

type Grant = { user: string; client: string; challenge: string; nonce?: string };
const codes = new Map<string, Grant>();

function tokens(issuer: string, { user, client, nonce }: Grant) {
  const locale = accountLocales.get(user);
  const common = { iss: issuer, sub: user, ...(locale ? { locale } : {}) };
  const [first = "", last = ""] = (user.split("@")[0] ?? "").split(".");
  const name = [first, last].filter(Boolean).join(" ");
  return {
    token_type: "Bearer",
    expires_in: 3600,
    access_token: sign({
      ...common,
      aud: "kubesec-api",
      email_verified: !user.startsWith("yangi"),
      realm_access: { roles: rolesOf(user) },
    }),
    refresh_token: `${client} ${user}`,
    id_token: sign({ ...common, aud: client, name, email: user, ...(nonce ? { nonce } : {}) }),
  };
}

/** The realm roles of a fixture user, by the start of its name. */
export function rolesOf(user: string): string[] {
  if (user.startsWith("admin")) return ["kubesec-admin"];
  if (user.startsWith("teacher")) return ["teacher"];
  if (user.startsWith("moderator")) return ["moderator"];
  return ["student"];
}

/** The `sub` and `locale` of an access token this issuer signed. */
function claimsOf(token: string): { sub?: string; locale?: string } {
  const payload = token.split(".")[1];
  if (!payload) return {};
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
    sub?: string;
    locale?: string;
  };
}

/** The `sub` of an access token this issuer signed. */
export function subjectOf(token: string): string | null {
  return claimsOf(token).sub ?? null;
}

/** The `locale` of an access token this issuer signed: the account's language, when it has one. */
export function localeClaimOf(token: string): string | null {
  return claimsOf(token).locale ?? null;
}

/** Answers a request below `/realms/kubesec`. */
export async function oidc(
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  issuer: string,
) {
  const json = (status: number, value: unknown) => {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(value));
  };
  const endpoint = `${issuer}/protocol/openid-connect`;

  switch (url.href.slice(issuer.length).split("?")[0]) {
    case "/.well-known/openid-configuration":
      return json(200, {
        issuer,
        authorization_endpoint: `${endpoint}/auth`,
        token_endpoint: `${endpoint}/token`,
        // Auth.js wants it to exist, but reads the ID token.
        userinfo_endpoint: `${endpoint}/userinfo`,
        jwks_uri: `${endpoint}/certs`,
        end_session_endpoint: `${endpoint}/logout`,
        response_types_supported: ["code"],
        subject_types_supported: ["public"],
        id_token_signing_alg_values_supported: ["RS256"],
        code_challenge_methods_supported: ["S256"],
      });
    case "/protocol/openid-connect/certs":
      return json(200, {
        keys: [{ ...publicKey.export({ format: "jwk" }), kid: "e2e", alg: "RS256", use: "sig" }],
      });
    case "/protocol/openid-connect/auth": {
      const query = url.searchParams;
      const challenge = query.get("code_challenge");
      const back = query.get("redirect_uri");
      if (!back || !challenge || query.get("code_challenge_method") !== "S256") {
        return json(400, { error: "invalid_request" });
      }
      const code = randomUUID();
      const user =
        query.get("login_hint") || cookie(request, USER_COOKIE) || "aziza.namuna@example.test";
      const picked = cookie(request, PICKED_LOCALE_COOKIE);
      if (picked) accountLocales.set(user, picked);
      codes.set(code, {
        user,
        client: query.get("client_id") ?? "",
        challenge,
        nonce: query.get("nonce") ?? undefined,
      });
      const target = new URL(back);
      target.searchParams.set("code", code);
      target.searchParams.set("state", query.get("state") ?? "");
      target.searchParams.set("iss", issuer);
      response.writeHead(302, { location: target.href });
      return response.end();
    }
    case "/protocol/openid-connect/token": {
      const form = new URLSearchParams(await readBody(request));
      if (form.get("grant_type") === "refresh_token") {
        const [client = "", user = ""] = (form.get("refresh_token") ?? "").split(" ");
        return json(200, tokens(issuer, { user, client, challenge: "" }));
      }
      const code = form.get("code") ?? "";
      const grant = codes.get(code);
      codes.delete(code);
      const challenge = createHash("sha256")
        .update(form.get("code_verifier") ?? "")
        .digest("base64url");
      if (!grant || grant.challenge !== challenge) return json(400, { error: "invalid_grant" });
      return json(200, tokens(issuer, grant));
    }
    case "/protocol/openid-connect/logout":
      response.writeHead(204);
      return response.end();
    default:
      return json(404, { error: "not_found" });
  }
}

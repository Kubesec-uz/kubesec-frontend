import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  endSession,
  initialsOf,
  isFresh,
  realmRoles,
  safeRedirect,
  tokenLocale,
  tokensOf,
  validTokens,
  type TokenSet,
} from "../src/tokens";

const client = { issuer: "https://auth.test/realms/kubesec/", clientId: "kubesec-web" };
const NOW = 1_800_000_000;

const expired = (refreshToken?: string): TokenSet => ({
  accessToken: "old",
  refreshToken,
  expiresAt: NOW - 1,
});

function keycloak(answer: () => Response) {
  const calls: { url: string; body: URLSearchParams }[] = [];
  const send = async (url: string, init: RequestInit) => {
    calls.push({ url, body: init.body as URLSearchParams });
    return answer();
  };
  return { calls, send };
}

const fresh = () =>
  Response.json({ access_token: "new", refresh_token: "r2", expires_in: 300, token_type: "x" });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW * 1000);
});
afterEach(() => vi.useRealTimers());

describe("validTokens", () => {
  it("keeps a token that still lasts and replaces one that ends within 30 seconds", () => {
    expect(isFresh({ accessToken: "a", expiresAt: NOW + 31 })).toBe(true);
    expect(isFresh({ accessToken: "a", expiresAt: NOW + 30 })).toBe(false);
  });

  it("does not call Keycloak while the token lasts", async () => {
    const { calls, send } = keycloak(fresh);
    const tokens = { accessToken: "a", refreshToken: "r", expiresAt: NOW + 300 };
    expect(await validTokens(client, tokens, send)).toBe(tokens);
    expect(calls).toEqual([]);
  });

  it("refreshes with the client's credentials", async () => {
    const { calls, send } = keycloak(fresh);
    const tokens = await validTokens({ ...client, clientSecret: "s" }, expired("r-creds"), send);
    expect(tokens).toEqual({ accessToken: "new", refreshToken: "r2", expiresAt: NOW + 300 });
    expect(calls[0]!.url).toBe("https://auth.test/realms/kubesec/protocol/openid-connect/token");
    expect(Object.fromEntries(calls[0]!.body)).toEqual({
      grant_type: "refresh_token",
      client_id: "kubesec-web",
      client_secret: "s",
      refresh_token: "r-creds",
    });
  });

  it("sends no secret for a public client", async () => {
    const { calls, send } = keycloak(fresh);
    await validTokens(client, expired("r-public"), send);
    expect(calls[0]!.body.has("client_secret")).toBe(false);
  });

  it("shares one refresh between requests that arrive together", async () => {
    const { calls, send } = keycloak(fresh);
    const all = [1, 2, 3].map(() => validTokens(client, expired("r-shared"), send));
    expect((await Promise.all(all)).map((t) => t?.accessToken)).toEqual(["new", "new", "new"]);
    expect(calls).toHaveLength(1);
    vi.advanceTimersByTime(10_000);
    await validTokens(client, expired("r-shared"), send);
    expect(calls).toHaveLength(2);
  });

  it("is null when the session is over or cannot be refreshed", async () => {
    const over = keycloak(() => Response.json({ error: "invalid_grant" }, { status: 400 }));
    expect(await validTokens(client, expired("r-over"), over.send)).toBeNull();
    expect(await validTokens(client, expired(), over.send)).toBeNull();
    expect(over.calls).toHaveLength(1);
  });

  it("throws when Keycloak is down, and tries again next time", async () => {
    const down = keycloak(() => new Response("", { status: 503 }));
    await expect(validTokens(client, expired("r-down"), down.send)).rejects.toThrow("503");
    const up = keycloak(fresh);
    expect((await validTokens(client, expired("r-down"), up.send))?.accessToken).toBe("new");
  });
});

describe("sign-in and sign-out", () => {
  it("takes the tokens of the sign-in", () => {
    expect(tokensOf({ access_token: "a", refresh_token: "r", expires_at: 5 })).toEqual({
      accessToken: "a",
      refreshToken: "r",
      expiresAt: 5,
    });
    expect(tokensOf({})).toBeUndefined();
  });

  it("ends the Keycloak session", async () => {
    const { calls, send } = keycloak(() => new Response(null, { status: 204 }));
    await endSession(client, expired("r"), send);
    expect(calls[0]!.url).toBe("https://auth.test/realms/kubesec/protocol/openid-connect/logout");
    expect(calls[0]!.body.get("refresh_token")).toBe("r");
  });
});

describe("helpers", () => {
  const jwt = (payload: unknown) =>
    `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;

  it("reads Keycloak realm roles from the access token", () => {
    expect(realmRoles(jwt({ realm_access: { roles: ["kubesec-admin", 3] } }))).toEqual([
      "kubesec-admin",
    ]);
    expect(realmRoles(jwt({}))).toEqual([]);
    expect(realmRoles("not-a-token")).toEqual([]);
    expect(realmRoles(jwt({ realm_access: "x" }))).toEqual([]);
  });

  it("reads the account's language from a token", () => {
    expect(tokenLocale(jwt({ locale: "en" }))).toBe("en");
    expect(tokenLocale(jwt({ locale: "" }))).toBeUndefined();
    expect(tokenLocale(jwt({ locale: 3 }))).toBeUndefined();
    expect(tokenLocale(jwt({}))).toBeUndefined();
    expect(tokenLocale("not-a-token")).toBeUndefined();
  });

  it("returns only to same-app paths after sign-in", () => {
    expect(safeRedirect("/users?x=1")).toBe("/users?x=1");
    expect(safeRedirect("//evil.example")).toBe("/");
    expect(safeRedirect("/\\evil.example")).toBe("/");
    expect(safeRedirect("https://evil.example", "/learn")).toBe("/learn");
    expect(safeRedirect(null)).toBe("/");
  });

  it("builds initials", () => {
    expect(initialsOf("Ali Valiyev")).toBe("AV");
    expect(initialsOf("ali")).toBe("AL");
    expect(initialsOf(null, "vali@example.test")).toBe("VA");
    expect(initialsOf()).toBe("");
  });
});

import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { allowPage, ANSWER_CSP, HSTS, pageCsp, secured } from "../src/security-headers";

const PRODUCTION = {
  NODE_ENV: "production",
  AUTH_URL: "https://kubesec.test",
  AUTH_KEYCLOAK_ISSUER: "https://auth.kubesec.test/realms/kubesec",
  API: "https://api.kubesec.test",
  TERMINAL: "wss://terminal.kubesec.test",
};
const LOCAL = {
  NODE_ENV: "production",
  AUTH_URL: "http://kubesec.localhost:8000",
  AUTH_KEYCLOAK_ISSUER: "http://auth.kubesec.localhost:8000/realms/kubesec",
  API: "http://api.kubesec.localhost:8000",
  TERMINAL: "ws://terminal.kubesec.localhost:8000",
};
const NEEDS = { youtube: true, hls: true, sockets: ["API", "TERMINAL"] };

const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((part) => part.startsWith(`${name} `))
    ?.slice(name.length + 1);

describe("the policy of a page", () => {
  it("names the hosts of the environment", () => {
    const csp = pageCsp("abc", NEEDS, PRODUCTION);
    expect(directive(csp, "connect-src")).toBe(
      "'self' wss://api.kubesec.test wss://terminal.kubesec.test",
    );
    expect(directive(csp, "form-action")).toBe("'self' https://auth.kubesec.test");
    expect(directive(pageCsp("abc", NEEDS, LOCAL), "connect-src")).toBe(
      "'self' ws://api.kubesec.localhost:8000 ws://terminal.kubesec.localhost:8000",
    );
  });

  it("allows sockets to hosts under the site's own when an address is missing or broken", () => {
    for (const API of [undefined, "", "api.kubesec.test", "not an address"]) {
      expect(directive(pageCsp("abc", NEEDS, { ...PRODUCTION, API }), "connect-src")).toBe(
        "'self' wss://*.kubesec.test",
      );
      expect(directive(pageCsp("abc", NEEDS, { ...LOCAL, API }), "connect-src")).toBe(
        "'self' ws://*.kubesec.localhost:8000",
      );
    }
    expect(directive(pageCsp("abc", NEEDS, {}), "connect-src")).toBe("'self'");
  });

  it("gives an app without needs nothing from outside", () => {
    const csp = pageCsp("abc", {}, PRODUCTION);
    expect(directive(csp, "connect-src")).toBe("'self'");
    expect(directive(csp, "frame-src")).toBe("'none'");
    expect(csp).not.toMatch(/blob:|wss?:|youtube/);
  });

  it("has eval only in development and never inline scripts", () => {
    expect(pageCsp("abc", NEEDS, PRODUCTION)).not.toContain("unsafe-eval");
    expect(pageCsp("abc", NEEDS, { ...LOCAL, NODE_ENV: "development" })).toContain("unsafe-eval");
    expect(directive(pageCsp("abc", NEEDS, LOCAL), "script-src")).toBe(
      "'self' 'nonce-abc' 'strict-dynamic'",
    );
  });
});

describe("a request and its answer", () => {
  it("replaces a policy the client sent, with a new nonce each time", () => {
    const headers = { "content-security-policy": "script-src 'nonce-sent'" };
    const request = new NextRequest("https://kubesec.test/uz", { headers });
    const csp = allowPage(request, {});
    expect(request.headers.get("content-security-policy")).toBe(csp);
    expect(csp).not.toContain("nonce-sent");
    expect(allowPage(request, {})).not.toBe(csp);
  });

  it("sends HSTS only when the site's own address is https", () => {
    const sent = (env: Record<string, string>) =>
      secured(new Response(null), ANSWER_CSP, env).headers.get("strict-transport-security");
    expect(sent(PRODUCTION)).toBe(HSTS);
    expect(sent(LOCAL)).toBeNull();
    expect(sent({})).toBeNull();
    vi.stubEnv("AUTH_URL", "https://kubesec.test");
    expect(secured(new Response(null), ANSWER_CSP).headers.get("strict-transport-security")).toBe(
      HSTS,
    );
    vi.unstubAllEnvs();
  });
});

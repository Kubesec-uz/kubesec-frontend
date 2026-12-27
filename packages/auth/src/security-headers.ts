import type { NextRequest } from "next/server";

/**
 * The security headers of both apps (D-19.89 to D-19.91). The images are built once for every
 * domain and the policy names hosts, so `proxy.ts` sets the policy and HSTS per request from the
 * environment. FIXED_HEADERS are the same everywhere: `next.config.ts` sets them.
 */

type Env = Record<string, string | undefined>;

/**
 * For answers that are not pages: route handlers, files. core-api sends the same policy. The
 * proxy's header replaces a handler's own, so nothing here may be weaker than what a handler sets.
 */
export const ANSWER_CSP = "default-src 'none'; frame-ancestors 'none'";

/** On every answer, static files too. */
export const FIXED_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/**
 * One year. In production HAProxy replaces it with its own value, which also covers the subdomains
 * (kubesec-deploy, production/haproxy): the apps speak only for their own host.
 */
export const HSTS = "max-age=31536000";

/** The YouTube player of live lessons (core-api's address) and of recordings (`recordingEmbed`). */
const YOUTUBE = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];

export type PageNeeds = {
  /** The YouTube player. */
  youtube?: boolean;
  /** The lesson video: hls.js plays through a blob: address. */
  hls?: boolean;
  /**
   * The page opens WebSockets: names of the variables that may give the servers' public addresses.
   * Without them the servers are at hosts under the site's own.
   */
  sockets?: string[];
};

function originOf(address: string | undefined): string | null {
  if (!address) return null;
  try {
    const { origin } = new URL(address);
    return origin === "null" ? null : origin;
  } catch {
    return null;
  }
}

/** The WebSocket origin of a server's public address, which may be given as http(s) or ws(s). */
function socketOriginOf(address: string | undefined): string | null {
  try {
    const { protocol, host } = new URL(address ?? "");
    if (!host) return null;
    if (protocol === "https:" || protocol === "wss:") return `wss://${host}`;
    if (protocol === "http:" || protocol === "ws:") return `ws://${host}`;
  } catch {
    // Not an address: the same as none.
  }
  return null;
}

/** Whether visitors reach the app over https: its public address, never a request header. */
const isHttps = (env: Env) => env.AUTH_URL?.startsWith("https://") ?? false;

/**
 * Where a page may open WebSockets: the hosts of `names` when the environment has them all, else
 * the hosts under the site's own (`*.kubesec.uz`), where kubesec-deploy puts every service. The
 * wildcard keeps the services' random labels out of a header that every visitor gets.
 */
function socketSources(names: string[], env: Env): string[] {
  if (names.length === 0) return [];
  // `next dev` runs on localhost, with core-api at another address of this machine.
  if (env.NODE_ENV === "development") return ["ws:", "wss:"];
  const origins = names.map((name) => socketOriginOf(env[name]));
  if (origins.every((origin) => origin !== null)) return [...new Set(origins)];
  const site = socketOriginOf(env.AUTH_URL);
  return site ? [site.replace("://", "://*.")] : [];
}

/** The policy of a page. Every relaxed directive has its reason in D-19.90. */
export function pageCsp(nonce: string, needs: PageNeeds, env: Env = process.env): string {
  const dev = env.NODE_ENV === "development";
  const issuer = originOf(env.AUTH_KEYCLOAK_ISSUER);
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    // React's development build uses eval() for its error overlay.
    [
      "script-src",
      ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])],
    ],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'"]],
    ["font-src", ["'self'"]],
    ["connect-src", ["'self'", ...socketSources(needs.sockets ?? [], env)]],
    ["media-src", ["'self'", ...(needs.hls ? ["blob:"] : [])]],
    ["worker-src", ["'self'"]],
    ["frame-src", needs.youtube ? YOUTUBE : ["'none'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'none'"]],
    // The sign-in form ends at the identity server, and Chrome checks a form's redirects too.
    ["form-action", ["'self'", ...(issuer ? [issuer] : [])]],
    ["frame-ancestors", ["'none'"]],
  ];
  return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}

/**
 * Puts the page policy with a new nonce on the request, where Next.js reads the nonce for its own
 * scripts, and returns the policy for the answer. A policy the client sent is replaced.
 */
export function allowPage(request: NextRequest, needs: PageNeeds): string {
  const csp = pageCsp(btoa(crypto.randomUUID()), needs);
  request.headers.set("content-security-policy", csp);
  return csp;
}

/** Sets the policy on an answer; HSTS only when the site's public address is https. */
export function secured<R extends Response>(response: R, csp: string, env: Env = process.env): R {
  response.headers.set("content-security-policy", csp);
  if (isHttps(env)) response.headers.set("strict-transport-security", HSTS);
  return response;
}

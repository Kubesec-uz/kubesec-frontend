import { WEB_URL, ADMIN_URL, API_URL, WEB_BETA_URL, WEB_NO_BILLING_URL } from "./tests/env.ts";

/**
 * The servers the browser checks run against: the standalone output of both apps' last build and
 * the fixture API (api/server.ts), which also plays Keycloak. The values here are test values.
 */
const port = (url: string) => new URL(url).port;

/** Shells such as Fedora's export HOSTNAME, and Next.js would listen on that name only. */
const LISTEN = { HOSTNAME: "127.0.0.1" };

const env = (url: string, client: string) => ({
  ...LISTEN,
  AUTH_SECRET: "e2e-only-not-a-secret-e2e-only-not-a-secret",
  AUTH_TRUST_HOST: "true",
  AUTH_URL: url,
  AUTH_KEYCLOAK_ID: client,
  AUTH_KEYCLOAK_ISSUER: `${API_URL}/realms/kubesec`,
  KUBESEC_API_URL: API_URL,
  // The fixture API plays both WebSocket servers, at a host that is not under the site's own.
  KUBESEC_PUBLIC_API_URL: API_URL,
  KUBESEC_TERMINAL_PUBLIC_URL: API_URL.replace("http:", "ws:"),
});

const serve = (app: string, url: string) =>
  `node ../scripts/serve-standalone.mjs ${app} ${port(url)}`;

export const servers = [
  {
    name: "api",
    command: `node api/server.ts ${port(API_URL)}`,
    url: `${API_URL}/healthz`,
    env: {},
  },
  // A server whose address the caller gives is already running.
  ...(process.env.WEB_URL
    ? []
    : [
        {
          name: "web",
          command: serve("web", WEB_URL),
          url: WEB_URL,
          env: { ...env(WEB_URL, "kubesec-web"), KUBESEC_BILLING_ENABLED: "true" },
        },
      ]),
  // The same build without billing. Playwright starts the servers one by one, each once the one
  // before answers, so this one's copy of the static files cannot race the first one's.
  ...(process.env.WEB_NO_BILLING_URL
    ? []
    : [
        {
          name: "web-no-billing",
          command: serve("web", WEB_NO_BILLING_URL),
          url: WEB_NO_BILLING_URL,
          env: env(WEB_NO_BILLING_URL, "kubesec-web"),
        },
      ]),
  // The same build during the closed beta.
  ...(process.env.WEB_BETA_URL
    ? []
    : [
        {
          name: "web-beta",
          command: serve("web", WEB_BETA_URL),
          url: WEB_BETA_URL,
          env: {
            ...env(WEB_BETA_URL, "kubesec-web"),
            KUBESEC_BETA_INVITE_ONLY: "true",
            KUBESEC_WEB_SECRET: "e2e-only-not-a-secret-e2e-only-not-a-secret",
          },
        },
      ]),
  ...(process.env.ADMIN_URL
    ? []
    : [
        {
          name: "admin",
          command: serve("admin", ADMIN_URL),
          url: ADMIN_URL,
          env: { ...env(ADMIN_URL, "kubesec-admin"), AUTH_ADMIN_ROLE: "kubesec-admin" },
        },
      ]),
];

import path from "node:path";
import { ANSWER_CSP, FIXED_HEADERS } from "@kubesec/auth/security-headers";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");
const monorepoRoot = path.join(__dirname, "../..");

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  transpilePackages: [
    "@kubesec/api-client",
    "@kubesec/auth",
    "@kubesec/content-editor",
    "@kubesec/i18n",
    "@kubesec/ui",
    "@kubesec/tokens",
    "@kubesec/visual-editor",
    "@kubesec/visual-lesson",
  ],
  poweredByHeader: false,
  // The Content-Security-Policy and HSTS depend on the environment: proxy.ts sets them (D-19.89).
  headers: async () => [
    { source: "/:path*", headers: FIXED_HEADERS },
    {
      // The upload of a CTF file, whose body must not pass the proxy (proxy.ts).
      source: "/api/ctf/challenges/:id/attachments",
      headers: [{ key: "Content-Security-Policy", value: ANSWER_CSP }],
    },
  ],
  // `next dev` writes no AGENTS.md: neither the docs block nor the upgrade block (D-18.3).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // An image for a page goes through a Server Action (lib/actions/pages.ts): the API takes
    // 2 MiB, the default limit here is 1 MB.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default withNextIntl(config);

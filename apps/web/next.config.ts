import path from "node:path";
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
    "@kubesec/visual-lesson",
  ],
  poweredByHeader: false,
  // `next dev` writes no AGENTS.md: neither the docs block nor the upgrade block (D-18.3).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // app/global-not-found.tsx: the 404 outside the [locale] root layout (next-intl error-files docs).
    globalNotFound: true,
  },
};

export default withNextIntl(config);

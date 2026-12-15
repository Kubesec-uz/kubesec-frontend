import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");
const monorepoRoot = path.join(__dirname, "../..");

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  transpilePackages: ["@kubesec/api-client", "@kubesec/auth", "@kubesec/ui", "@kubesec/tokens"],
  poweredByHeader: false,
};

export default withNextIntl(config);

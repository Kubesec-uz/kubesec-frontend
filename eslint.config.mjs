// One flat config for the whole monorepo (ESLint resolves it upward from each package).
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettier from "eslint-config-prettier";
import { join } from "node:path";

// Absolute paths: ESLint runs from each package directory under Turborepo.
const root = import.meta.dirname;

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/coverage/**",
      "**/generated/**",
      "**/next-env.d.ts",
      "**/playwright-report/**",
      "**/dist_keycloak/**",
      "**/keycloakify-dev-resources/**",
      "apps/auth-theme/src/kc.gen.tsx",
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    settings: {
      next: { rootDir: [join(root, "apps/web/"), join(root, "apps/admin/")] },
    },
    rules: {
      // Accessibility is a hard requirement (PROMPT.md): use the strict jsx-a11y set.
      ...jsxA11y.flatConfigs.strict.rules,
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["packages/**"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  {
    // A Vite bundle served by the identity server: no Next.js router or image component.
    files: ["apps/auth-theme/**"],
    rules: { "@next/next/no-html-link-for-pages": "off", "@next/next/no-img-element": "off" },
  },
  prettier,
];

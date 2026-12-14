import { defineConfig, devices } from "@playwright/test";
import { ADMIN_URL, WEB_URL } from "./tests/env";

/**
 * Browser suite for both apps (real mouse clicks, axe, overflow). By default it builds nothing:
 * it starts the standalone servers from the last build (see README). Point WEB_URL / ADMIN_URL
 * at running servers to skip that.
 */
const server = (app: "web" | "admin", url: string) => ({
  command: `node ../scripts/serve-standalone.mjs ${app} ${new URL(url).port}`,
  url,
  reuseExistingServer: !process.env.CI,
  timeout: 60_000,
});

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    // CI sets PLAYWRIGHT_CHANNEL=chrome: Playwright's Chromium on Linux has no H.264/AAC, which
    // the lesson's HLS test stream uses. Locally the bundled Chromium is used by default.
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "web", testMatch: /web\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "admin", testMatch: /admin\.spec\.ts/, use: { baseURL: ADMIN_URL } },
    { name: "a11y", testMatch: /a11y\.spec\.ts/ },
  ],
  webServer: [
    ...(process.env.WEB_URL ? [] : [server("web", WEB_URL)]),
    ...(process.env.ADMIN_URL ? [] : [server("admin", ADMIN_URL)]),
  ],
});

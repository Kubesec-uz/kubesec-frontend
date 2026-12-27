import { defineConfig, devices } from "@playwright/test";
import { servers } from "./stack.ts";
import { ADMIN_URL, WEB_BETA_URL, WEB_NO_BILLING_URL, WEB_URL } from "./tests/env.ts";

/**
 * Browser suite for both apps (real mouse clicks, axe, overflow). It builds nothing: it starts the
 * standalone servers from the last build and the fixture API (see README). Point WEB_URL /
 * ADMIN_URL at running servers to skip that.
 */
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
    // The browser asks for Uzbek: unprefixed addresses and new profiles start in uz (D-19.15).
    locale: "uz-UZ",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "web", testMatch: /web\.spec\.ts/, use: { baseURL: WEB_URL } },
    // Anchored at the file name: "admin\.spec" alone also matched ctf-admin.spec.ts, whose tests
    // then ran twice.
    { name: "admin", testMatch: /\/admin\.spec\.ts$/, use: { baseURL: ADMIN_URL } },
    { name: "labs", testMatch: /labs\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "catalogue", testMatch: /catalogue\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "a11y", testMatch: /a11y\.spec\.ts/ },
    { name: "reduced", testMatch: /reduced\.spec\.ts/ },
    { name: "segmented", testMatch: /segmented\.spec\.ts/ },
    // Step 22: the security headers of both apps, and no violation of their policies.
    { name: "headers", testMatch: /\/headers\.spec\.ts$/ },
    { name: "routes", testMatch: /routes\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "locale", testMatch: /locale\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "leftovers", testMatch: /leftovers\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "pages", testMatch: /pages\.spec\.ts/, use: { baseURL: ADMIN_URL } },
    { name: "ctf", testMatch: /ctf\.spec\.ts/, use: { baseURL: WEB_URL } },
    { name: "ctf-admin", testMatch: /ctf-admin\.spec\.ts/, use: { baseURL: ADMIN_URL } },
    // Step 21: the reading layout of a text lesson, and the docs pages.
    { name: "reading", testMatch: /\/reading\.spec\.ts$/, use: { baseURL: WEB_URL } },
    { name: "docs", testMatch: /\/docs\.spec\.ts$/, use: { baseURL: WEB_URL } },
    // Step 21: the editors of lessons and docs in the admin panel.
    {
      name: "content-lessons",
      testMatch: /\/content-lessons\.spec\.ts$/,
      use: { baseURL: ADMIN_URL },
    },
    { name: "content-docs", testMatch: /\/content-docs\.spec\.ts$/, use: { baseURL: ADMIN_URL } },
    // Anchored: "visual\.spec" alone would also match visual-admin.spec.ts.
    { name: "visual", testMatch: /\/visual\.spec\.ts$/, use: { baseURL: WEB_URL } },
    { name: "visual-admin", testMatch: /\/visual-admin\.spec\.ts$/, use: { baseURL: ADMIN_URL } },
    // Step 21: the teacher's area of the web app (and the admin's switch for a teacher's page).
    { name: "teach", testMatch: /\/teach\.spec\.ts$/, use: { baseURL: WEB_URL } },
    { name: "teach-content", testMatch: /\/teach-content\.spec\.ts$/, use: { baseURL: WEB_URL } },
    { name: "teach-visual", testMatch: /\/teach-visual\.spec\.ts$/, use: { baseURL: WEB_URL } },
    // Step 22: a lesson's YouTube video in the studio, on the learner's page and in the admin app.
    { name: "live-video", testMatch: /\/live-video\.spec\.ts$/, use: { baseURL: WEB_URL } },
    // Step 22: the feedback button of the web app, and its messages in the admin app.
    { name: "feedback", testMatch: /\/feedback\.spec\.ts$/, use: { baseURL: WEB_URL } },
    {
      name: "billing-off",
      testMatch: /billing-off\.spec\.ts/,
      use: { baseURL: WEB_NO_BILLING_URL },
    },
    // Step 22: signing up with an invite code, and the codes in the admin app.
    { name: "beta", testMatch: /\/beta\.spec\.ts$/, use: { baseURL: WEB_BETA_URL } },
  ],
  webServer: servers.map((server) => ({
    ...server,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  })),
});

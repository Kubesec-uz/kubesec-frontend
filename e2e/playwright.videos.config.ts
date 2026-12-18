import { defineConfig, devices } from "@playwright/test";
import { servers } from "./stack.ts";
import { ADMIN_URL, WEB_URL } from "./tests/env.ts";

/**
 * Records the review videos of the motion work into ../docs/motion (see its README): key flows
 * at 1440×900 with motion on, at a person's pace. One worker, so a recording is not slowed by
 * another. Projects web and admin start the fixture servers like the browser suite (build both
 * apps first); project stack needs the running stack of ../kubesec-deploy (`make up` there).
 *
 *   pnpm videos --project=web --project=web-390 --project=admin
 *   pnpm videos --project=stack
 */
export default defineConfig({
  testDir: "videos",
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: [["list"]],
  outputDir: "test-results/videos",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
    video: { mode: "on", size: { width: 1440, height: 900 } },
  },
  projects: [
    { name: "web", testMatch: /web\.video\.ts/, use: { baseURL: WEB_URL } },
    {
      name: "web-390",
      testMatch: /mobile\.video\.ts/,
      use: {
        baseURL: WEB_URL,
        viewport: { width: 390, height: 844 },
        video: { mode: "on", size: { width: 390, height: 844 } },
      },
    },
    { name: "admin", testMatch: /admin\.video\.ts/, use: { baseURL: ADMIN_URL } },
    { name: "stack", testMatch: /stack\.video\.ts/ },
  ],
  webServer: servers.map((server) => ({
    ...server,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  })),
});

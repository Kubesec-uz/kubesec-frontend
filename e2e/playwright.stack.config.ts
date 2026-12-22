import { defineConfig, devices } from "@playwright/test";

/**
 * Browser checks against the running stack of ../kubesec-deploy (`make up` there first): the real
 * identity server with the sign-in theme, core-api, the worker and the mail catcher. It starts
 * nothing. One worker: the tests share accounts of the stack.
 */
export default defineConfig({
  testDir: "stack",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    // The browser asks for Uzbek, as in the fixture suite (D-19.15): unprefixed addresses and new
    // profiles start in uz. The language specs give their contexts other languages.
    locale: "uz-UZ",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
});

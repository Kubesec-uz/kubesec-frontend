import { expect, test } from "@playwright/test";
import { ADMIN, LOCALHOST, WEB, YOUTUBE_REDIRECT_URI } from "./env.ts";
import { signInStaff } from "./people.ts";

/**
 * Google's YouTube round trip against the running stack (backend D-219, frontend D-19.51). Google
 * accepts plain http only on `localhost`, so the proxy serves core-api's callback there and sends
 * everything else to the web app. Google itself is never called: the browser stops at its address.
 */

const CALLBACK = "/api/v1/youtube/oauth/callback";

test("localhost serves only Google's YouTube return and sends everything else to the web app", async ({
  request,
}) => {
  const other = await request.get(`${LOCALHOST}/courses?x=1`, { maxRedirects: 0 });
  expect(other.status()).toBe(302);
  expect(other.headers().location).toBe(`${WEB}/courses?x=1`);

  const callback = await request.get(`${LOCALHOST}${CALLBACK}?error=access_denied`, {
    maxRedirects: 0,
  });
  if (callback.status() === 404) {
    // core-api's answer while YouTube is off, not the proxy's "Unknown hostname".
    expect(await callback.text()).not.toContain("Unknown hostname");
    return;
  }
  expect(callback.status()).toBe(303);
  expect(callback.headers().location).toBe(`${ADMIN}/live?youtube=denied`);
  expect(callback.headers()["cache-control"]).toBe("no-store");
});

test("the YouTube authorization is bound to a sealed, single-use state, without the admin's cookie", async ({
  browser,
}) => {
  // A staff sign-in waits for a fresh one-time code (up to 30 s).
  test.setTimeout(120_000);
  const admin = await signInStaff(browser, "admin@kubesec.example", "admin");
  const page = admin.page;
  await page.goto(`${ADMIN}/live`);
  const panel = page.getByRole("region", { name: "Efir provayderi" });
  await expect(panel).toBeVisible();
  const connect = panel.getByRole("button", { name: "YouTube kanalini ulash" });
  test.skip(
    !(await connect.isVisible()),
    "YouTube is not configured on this stack (KUBESEC_LIVE_FAKE, YOUTUBE_CLIENT_ID)",
  );

  let authorize = "";
  await page.route("https://accounts.google.com/**", async (route) => {
    authorize = route.request().url();
    await route.fulfill({ contentType: "text/html", body: "<title>Google (stub)</title>" });
  });
  await connect.click();
  await expect.poll(() => authorize).not.toBe("");
  const asked = new URL(authorize).searchParams;
  expect(asked.get("redirect_uri")).toBe(YOUTUBE_REDIRECT_URI);
  expect(new URL(YOUTUBE_REDIRECT_URI).hostname).toBe("localhost");
  expect(asked.get("code_challenge_method")).toBe("S256");
  expect(asked.get("access_type")).toBe("offline");
  const state = asked.get("state") ?? "";
  expect(state).toMatch(/^local:v1:/);

  const back = (query: Record<string, string>) =>
    `${YOUTUBE_REDIRECT_URI}?${new URLSearchParams(query).toString()}`;
  const alert = panel.getByRole("alert");

  // A changed state: refused, and the result leaves the address.
  const at = Math.floor(state.length / 2);
  const changed = `${state.slice(0, at)}${state[at] === "A" ? "B" : "A"}${state.slice(at + 1)}`;
  await page.goto(back({ state: changed, code: "fake-code" }));
  await expect(alert).toContainText("Ulash havolasi eskirgan");
  await expect(page).toHaveURL(`${ADMIN}/live`);

  // Declined on Google's page: the state is spent, so the same address cannot be used again.
  await page.goto(back({ error: "access_denied", state }));
  await expect(alert).toContainText("Ruxsat berilmadi");
  await page.goto(back({ state, code: "fake-code", scope: "x", authuser: "0" }));
  await expect(alert).toContainText("Ulash havolasi eskirgan");
  await expect(panel.getByText("Kanal ulanmagan")).toBeVisible();
  await admin.context.close();
});

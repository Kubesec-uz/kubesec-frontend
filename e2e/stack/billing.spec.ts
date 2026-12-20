import { expect, test } from "@playwright/test";
import { API, BILLING, WEB } from "./env.ts";
import { register } from "./people.ts";

/**
 * Step 13 bug 3 on the real stack: with billing off, core-api has no checkout route (it answered
 * 503 before) and the web app offers no checkout (backend D-118).
 */

test("billing off: core-api has no checkout or webhooks, and the web app offers none", async ({
  browser,
  request,
}) => {
  test.skip(BILLING, "the stack's .env turns billing on");
  test.setTimeout(90_000);
  const headers = { host: API.host };
  // Not signed in: an existing route would answer 401, a missing one 404.
  for (const path of [
    "/api/v1/checkout",
    "/api/v1/webhooks/payme",
    "/api/v1/webhooks/click/prepare",
  ]) {
    const answer = await request.post(`${API.url}${path}`, { headers, data: {} });
    expect(answer.status(), path).toBe(404);
  }
  expect((await request.get(`${API.url}/api/v1/plans`, { headers })).status()).toBe(200);

  const { context, page } = await register(browser, "Narx");
  await page.goto(`${WEB}/pricing`);
  const pro = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: "Pro", exact: true }) });
  await expect(pro.getByRole("link")).toHaveText("Bogʻlanish");
  for (const path of ["/checkout", "/checkout/00000000-0000-7000-8000-000000000801"]) {
    const response = await page.goto(`${WEB}${path}`);
    expect(response?.status(), path).toBe(404);
  }
  await context.close();
});

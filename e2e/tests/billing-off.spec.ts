import { expect, test, type Page } from "@playwright/test";
import { API_URL } from "./env.ts";
import { localized, signIn } from "./helpers.ts";

/**
 * The web app without billing, as kubesec-deploy runs it by default (step 13 bug 3; backend
 * D-118): core-api has no checkout route then, so no page may offer or call it. The fixture API
 * counts checkout calls per user; web.spec.ts shows that the count works.
 */

const NOT_FOUND = "Bu sahifa klasterda topilmadi";
const ORDER = "00000000-0000-7000-8000-000000000801";

/** The paths of every link on the page. */
const linkPaths = (page: Page) =>
  page
    .locator("a[href]")
    .evaluateAll((links) =>
      links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
    );

test("without billing no page offers checkout and nothing calls it", async ({ page }) => {
  const user = await signIn(page, { to: "/pricing" });
  const pro = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: "Pro", exact: true }) });
  await expect(pro.getByRole("link")).toHaveText("Bogʻlanish");
  await expect(pro.getByRole("link")).toHaveAttribute("href", "/uz/about");

  for (const path of ["/", "/learn", "/pricing", "/settings", "/settings/payments", "/courses"]) {
    const response = await page.goto(localized(path));
    expect(response?.status(), path).toBeLessThan(400);
    const checkout = (await linkPaths(page)).filter((link) => link.startsWith("/uz/checkout"));
    expect(checkout, path).toEqual([]);
  }
  for (const path of ["/checkout", `/checkout/${ORDER}`]) {
    const response = await page.goto(localized(path));
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: NOT_FOUND }), path).toBeVisible();
  }

  const calls = await page.request.get(`${API_URL}/e2e/checkouts?user=${encodeURIComponent(user)}`);
  expect(await calls.json()).toEqual({ calls: 0 });
});

import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import { API_URL, WEB_NO_BILLING_URL } from "./env.ts";
import { expectAccessible, localized, signIn, watchErrors } from "./helpers.ts";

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
  // Nothing is sold, so no plan and no price is shown: the page says "coming soon" (D-19.54).
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tez kunda");
  await expect(page.getByRole("article")).toHaveCount(0);
  // Signed in, the one button leads to the courses.
  const links = page.getByRole("main").getByRole("link");
  await expect(links).toHaveCount(1);
  await expect(links).toHaveText("Kurslarga oʻtish");
  await expect(links).toHaveAttribute("href", "/uz/courses");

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

/** The "coming soon" page and the badge beside its links, per language (D-19.54). */
const SOON: Record<Locale, { title: string; lead: string; signUp: string; pricing: string }> = {
  uz: {
    title: "Tez kunda",
    lead: "Hozircha platforma bepul. Tariflar va narxlar tez kunda eʼlon qilinadi.",
    signUp: "Roʻyxatdan oʻtish",
    pricing: "Narxlar",
  },
  ru: {
    title: "Скоро",
    lead: "Сейчас платформа бесплатна. Тарифы и цены скоро объявим.",
    signUp: "Зарегистрироваться",
    pricing: "Цены",
  },
  en: {
    title: "Coming soon",
    lead: "The platform is free for now. Plans and prices will be announced soon.",
    signUp: "Sign up",
    pricing: "Pricing",
  },
};

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test(`pricing says "coming soon" without billing: ${locale} @${width}`, async ({ page }) => {
      const text = SOON[locale];
      const errors = watchErrors(page);
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(`/${locale}/pricing`);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await page.evaluate(() => document.fonts.ready);

      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expect(main.getByText(text.lead, { exact: true })).toBeVisible();
      // No plan, no price, no FAQ, no checkout: one button, to the sign-up page.
      await expect(main.getByRole("article")).toHaveCount(0);
      await expect(main.locator("details")).toHaveCount(0);
      await expect(main).not.toContainText(/\d/);
      await expect(main.getByRole("link")).toHaveCount(1);
      await expect(main.getByRole("link")).toHaveText(text.signUp);
      await expect(main.getByRole("link")).toHaveAttribute("href", `/${locale}/register`);
      await expect(page.locator(`a[href*="/checkout"]`)).toHaveCount(0);

      // Search engines leave the notice out.
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page).toHaveTitle(new RegExp(text.title));

      // The header and the footer keep the link, with the badge beside it.
      for (const nav of [page.getByRole("banner"), page.getByRole("contentinfo")]) {
        const link = nav.getByRole("link", { name: `${text.pricing} ${text.title}`, exact: true });
        await expect(link).toHaveAttribute("href", `/${locale}/pricing`);
        await expect(link.getByText(text.title, { exact: true })).toBeVisible();
      }

      await expectAccessible(page, width);
      errors.expectNone();
    });
  }
}

test("without billing the sitemap leaves the pricing page out", async ({ page }) => {
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${WEB_NO_BILLING_URL}/uz/courses</loc>`);
  expect(sitemap).not.toContain("/pricing");
});

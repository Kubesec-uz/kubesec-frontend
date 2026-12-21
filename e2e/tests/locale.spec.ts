import { LOCALE_COOKIE } from "@kubesec/i18n";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { API_URL, WEB_URL } from "./env.ts";
import { click, signIn, signInAs, watchErrors } from "./helpers.ts";

/**
 * The three languages (frontend D-19.10 to D-19.14): the switcher keeps the page, the cookie and
 * the profile keep the choice, and "/" goes to the profile's language, then the cookie's, then
 * Accept-Language's, then Uzbek. Selectors do not depend on the translations.
 */

const NAMES = { uz: "Oʻzbekcha", ru: "Русский", en: "English" } as const;

const switcher = (page: Page) =>
  page.locator("header").getByRole("button", { name: /Oʻzbekcha|Русский|English/ });

async function choose(page: Page, name: string) {
  await click(page, switcher(page));
  await click(page, page.getByRole("menuitemradio", { name, exact: true }));
}

async function cookie(page: Page, name: string) {
  return (await page.context().cookies(WEB_URL)).find((c) => c.name === name)?.value;
}

async function profileLocale(page: Page, user: string) {
  const answer = await page.request.get(`${API_URL}/e2e/settings?user=${encodeURIComponent(user)}`);
  return ((await answer.json()) as { locale: string }).locale;
}

/** Where "/" leads, without following the language's own redirects further. */
async function home(page: Page) {
  await page.goto("/");
  return new URL(page.url()).pathname;
}

async function freshPage(browser: Browser, options: Parameters<Browser["newPage"]>[0] = {}) {
  return browser.newPage({ baseURL: WEB_URL, ...options });
}

test("the switcher keeps the page and its query, and the cookie keeps the choice", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/uz/community?tab=forum");
  await expect(switcher(page)).toContainText(NAMES.uz);
  await click(page, switcher(page));
  // Each language in its own language, marked for screen readers; the current one checked.
  for (const [locale, name] of Object.entries(NAMES)) {
    await expect(page.getByRole("menuitemradio", { name })).toHaveAttribute("lang", locale);
  }
  await expect(page.getByRole("menuitemradio", { name: NAMES.uz })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await click(page, page.getByRole("menuitemradio", { name: NAMES.ru }));
  await expect(page).toHaveURL(/\/ru\/community\?tab=forum$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(switcher(page)).toContainText(NAMES.ru);
  expect(await cookie(page, LOCALE_COOKIE)).toBe("ru");

  // The cookie leads "/" there, and the links of the page stay in the language.
  expect(await home(page)).toBe("/ru");
  await expect(page.locator('a[href="/ru/courses"]').first()).toBeAttached();
  errors.expectNone();
});

test("signed in: the choice is saved to the profile, and the profile comes before the cookie", async ({
  page,
  browser,
}) => {
  const errors = watchErrors(page);
  const user = await signIn(page, { to: "/settings" });
  await choose(page, NAMES.ru);
  await expect(page).toHaveURL(/\/ru\/settings$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect.poll(() => profileLocale(page, user)).toBe("ru");

  // Another language visited later (or another device's cookie): "/" still follows the profile.
  await page.context().addCookies([{ name: LOCALE_COOKIE, value: "en", url: WEB_URL }]);
  expect(await home(page)).toBe("/ru");
  // A prefixed address is not redirected: it is the language the link was shared in.
  await page.goto("/en/learn");
  await expect(page).toHaveURL(/\/en\/learn$/);
  errors.expectNone();

  // A new sign-in elsewhere reads the profile: Russian beats the browser's Uzbek.
  const other = await freshPage(browser);
  await signInAs(other, user);
  await other.goto("/uz/login?callbackUrl=%2Fuz%2Flearn");
  await other.waitForURL(/\/uz\/learn$/);
  expect(await home(other)).toBe("/ru");
  await other.close();
});

test("without a profile: the cookie, then Accept-Language, then Uzbek", async ({ browser }) => {
  const byCookie = await freshPage(browser, { locale: "ru-RU" });
  await byCookie.context().addCookies([{ name: LOCALE_COOKIE, value: "en", url: WEB_URL }]);
  expect(await home(byCookie)).toBe("/en");
  await byCookie.close();

  const byHeader = await freshPage(browser, { locale: "ru-RU" });
  expect(await home(byHeader)).toBe("/ru");
  // An unprefixed address keeps its path and query.
  await byHeader.goto("/community?tab=forum");
  await expect(byHeader).toHaveURL(/\/ru\/community\?tab=forum$/);
  await byHeader.close();

  const neither = await freshPage(browser, { locale: "de-DE" });
  expect(await home(neither)).toBe("/uz");
  await neither.close();
});

test("the sign-in page is asked for the page's language (ui_locales)", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith("/protocol/openid-connect/auth")) {
      asked.push(url.searchParams.get("ui_locales") ?? "");
    }
  });
  await signInAs(page, `aziza.${Date.now()}@example.test`);
  await page.goto("/en/login?callbackUrl=%2Fen%2Fprofile");
  await page.waitForURL(/\/en\/profile$/);
  expect(asked).toEqual(["en"]);
});

test("pages name their languages for search engines", async ({ page }) => {
  await page.goto("/ru/courses");
  const href = (selector: string) => page.locator(selector).getAttribute("href");
  expect(await href('link[rel="canonical"]')).toBe(`${WEB_URL}/ru/courses`);
  for (const lang of ["uz", "ru", "en"]) {
    expect(await href(`link[rel="alternate"][hreflang="${lang}"]`)).toBe(
      `${WEB_URL}/${lang}/courses`,
    );
  }
  expect(await href('link[rel="alternate"][hreflang="x-default"]')).toBe(`${WEB_URL}/uz/courses`);
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${WEB_URL}/en/pricing</loc>`);
  expect(sitemap).toContain(`hreflang="x-default" href="${WEB_URL}/uz/pricing"`);
});

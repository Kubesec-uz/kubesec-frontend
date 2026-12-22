import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { collectPageText, findUzbekLeftovers } from "../../packages/i18n/src/leftovers.ts";
import { ADMIN, AUTH, WEB } from "./env.ts";
import { mailTo } from "./mail.ts";
import { signInStaff } from "./people.ts";

/**
 * A learner and the admin use the real stack in Russian and in English (step 19 brief, "Real
 * stack run as learner and admin in ru and en"): every page answers, speaks the language (no
 * Uzbek of the platform's own; content keeps its `lang="uz"`), and throws nothing. The learner
 * signs up from the site in that language, so the sign-in pages follow it (`ui_locales`) and the
 * new profile keeps it: `/` brings them back to it without a cookie.
 */

const WORDS = {
  ru: {
    signUp: "Регистрация",
    fullName: "Имя и фамилия",
    password: "Пароль",
    create: "Зарегистрироваться",
    menu: "Русский",
    confirmSubject: "Подтвердите email — KubeSec.uz",
    welcomeSubject: "Добро пожаловать!",
    switcher: "Язык",
    /** A browser language other than the page's. */
    other: "en-US",
  },
  en: {
    signUp: "Sign up",
    fullName: "Full name",
    password: "Password",
    create: "Sign up",
    menu: "English",
    confirmSubject: "Verify your email — KubeSec.uz",
    welcomeSubject: "Welcome!",
    switcher: "Language",
    other: "ru-RU",
  },
} as const;

const LEARNER_PAGES = [
  "/learn",
  "/courses",
  "/articles",
  "/docs",
  "/pricing",
  "/about",
  "/community",
  "/play",
  "/play/free",
  "/ctf",
  "/classes",
  "/live",
  "/notifications",
  "/profile",
  "/profile/certificates",
  "/settings",
  "/settings/payments",
  "/verify",
];

const ADMIN_PAGES = [
  "/",
  "/users",
  "/users/new",
  "/courses",
  "/labs",
  "/labs/sessions",
  "/content",
  "/exams",
  "/payments",
  "/exports",
  "/live",
  "/settings",
  "/translations",
];

/** Opens `url` and checks status, language and words; returns nothing, fails with the page. */
async function expectPage(page: Page, url: string, language: string, status = 200) {
  const response = await page.goto(url);
  expect(response?.status(), url).toBe(status);
  await expect(page.locator("html"), url).toHaveAttribute("lang", language);
  await expect(page.locator(".skeleton-group")).toHaveCount(0);
  expect(findUzbekLeftovers(await page.evaluate(collectPageText)), url).toEqual([]);
}

for (const language of ["ru", "en"] as const) {
  const words = WORDS[language];

  test(`/${language}/forgot-password opens the identity server's reset page in ${language}`, async ({
    browser,
  }) => {
    // The browser asks for another language: the page's comes from the site (kc_locale).
    const context = await browser.newContext({
      locale: words.other,
    });
    const page = await context.newPage();
    await page.goto(`${WEB}/${language}/forgot-password`);
    await page.waitForURL((url) => url.origin === AUTH);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    expect(findUzbekLeftovers(await page.evaluate(collectPageText)), page.url()).toEqual([]);
    await context.close();
  });

  test(`the sign-in page in ${language} fits 390 px, switcher included`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: words.other,
    });
    const page = await context.newPage();
    await page.goto(`${WEB}/${language}/login`);
    await page.waitForURL((url) => url.origin === AUTH);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    const switcher = page.getByRole("navigation", { name: words.switcher });
    await expect(switcher.getByRole("link")).toHaveCount(3);
    for (const link of await switcher.getByRole("link").all()) await expect(link).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    await context.close();
  });

  test(`a learner who signs up in ${language} uses the site in ${language}`, async ({
    browser,
    request,
  }) => {
    test.setTimeout(180_000);
    // The browser asks for another language: the page's comes from the site, not from it.
    const context = await browser.newContext({ locale: words.other });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));

    await page.goto(`${WEB}/${language}`);
    await page.getByRole("banner").getByRole("link", { name: words.signUp }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await page.getByLabel(words.fullName).fill("Til Sinov");
    const email = `til.${language}.${randomUUID().slice(0, 8)}@kubesec.example`;
    await page.getByLabel("Email").fill(email);
    await page.getByLabel(words.password, { exact: true }).fill(`Sinov-${randomUUID()}`);
    await page.getByRole("button", { name: words.create, exact: true }).click();
    await page.waitForURL(`${WEB}/${language}/learn`);

    for (const path of LEARNER_PAGES) await expectPage(page, `${WEB}/${language}${path}`, language);
    // A problem of the API (an id that is no lesson) in the page's language.
    await expectPage(page, `${WEB}/${language}/live/not-a-uuid`, language, 404);

    // The profile keeps the language: without the cookie, `/` still leads to it.
    await context.clearCookies({ name: "NEXT_LOCALE" });
    await page.goto(WEB);
    await expect(page).toHaveURL(new RegExp(`^${WEB}/${language}(/|$)`));
    expect(errors).toEqual([]);
    await context.close();

    // The e-mails of the sign-up speak it too: the identity server's confirmation (it got the
    // profile's language first, backend D-199) and core-api's welcome.
    for (const subject of [words.confirmSubject, words.welcomeSubject]) {
      const mail = await mailTo(request, email, subject);
      expect(findUzbekLeftovers(mail.Text), subject).toEqual([]);
    }
  });
}

test("the admin uses the admin app in ru and in en", async ({ browser }) => {
  test.setTimeout(300_000);
  const { context, page } = await signInStaff(browser, "admin@kubesec.example", "admin");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  const menu = page.getByRole("complementary").getByRole("button");
  const choose = async (name: string, lang: string) => {
    await menu.click();
    await page.getByRole("menu").getByRole("menuitemradio", { name, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
  };
  try {
    for (const language of ["ru", "en"] as const) {
      await page.goto(ADMIN);
      await choose(WORDS[language].menu, language);
      for (const path of ADMIN_PAGES) await expectPage(page, `${ADMIN}${path}`, language);
    }
  } finally {
    // The seeded admin is shared with the other stack tests, which speak Uzbek.
    await page.goto(ADMIN);
    await choose("Oʻzbekcha", "uz");
  }
  expect(errors).toEqual([]);
  await context.close();
});

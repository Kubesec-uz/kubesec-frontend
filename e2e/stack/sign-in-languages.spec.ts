import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { collectPageText, findUzbekLeftovers } from "../../packages/i18n/src/leftovers.ts";
import { AUTH, WEB } from "./env.ts";
import { mailTo } from "./mail.ts";
import { register } from "./people.ts";

/**
 * The sign-in pages and the identity server's e-mails in Russian and English (step 19, frontend
 * D-19.30 to D-19.32). The site sends its language to the sign-in page (`ui_locales`); a choice on
 * the page's switcher also becomes the user's language, and the server's e-mails follow the
 * user's language before the page's (Keycloak's order: the choice on the page, the user's
 * profile, `ui_locales`, the cookie, Accept-Language, the realm's default).
 */

const SERVER_NAME = /keycloak/i;
const SWITCHER = ["Oʻzbekcha", "Русский", "English"];

/** What the pages and e-mails say in each language (apps/auth-theme: i18n.ts, messages_*.properties). */
const LANGUAGES = {
  ru: {
    name: "Русский",
    switcher: "Язык",
    welcome: "С возвращением",
    signUpTab: "Регистрация",
    signUpTitle: "Создайте аккаунт",
    fullName: "Имя и фамилия",
    password: "Пароль",
    signIn: "Войти",
    signUp: "Зарегистрироваться",
    resetSubject: "Восстановление пароля — KubeSec.uz",
    welcomeSubject: "Добро пожаловать!",
    resetTitle: "Восстановление пароля",
  },
  en: {
    name: "English",
    switcher: "Language",
    welcome: "Welcome back",
    signUpTab: "Sign up",
    signUpTitle: "Create an account",
    fullName: "Full name",
    password: "Password",
    signIn: "Sign in",
    signUp: "Sign up",
    resetSubject: "Reset your password — KubeSec.uz",
    welcomeSubject: "Welcome!",
    resetTitle: "Reset your password",
  },
} as const;

type Language = keyof typeof LANGUAGES;

/** The page is in `language` throughout: no Uzbek left, no name of the identity server. */
async function expectSpoken(page: Page, language: Language) {
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  // The switcher's "Oʻzbekcha" carries lang="uz", so the check passes over it.
  expect(findUzbekLeftovers(await page.evaluate(collectPageText)), page.url()).toEqual([]);
  expect(await page.title()).not.toMatch(SERVER_NAME);
  expect(await page.locator("body").innerText()).not.toMatch(SERVER_NAME);
}

/**
 * Registers a new learner who picked `language` on the sign-in page's switcher: the page opens in
 * Uzbek, the switcher turns it into `language`, and the server keeps that choice as the user's
 * language once they are signed in.
 */
async function registerChoosing(browser: Browser, language: Language) {
  const words = LANGUAGES[language];
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = `til.${language}.${randomUUID().slice(0, 8)}@kubesec.example`;
  await page.goto(`${WEB}/uz/login`);
  await expect(page.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Til" })
    .getByRole("link", { name: words.name })
    .click();
  await expect(page.getByRole("heading", { name: words.welcome })).toBeVisible();
  await page.getByRole("link", { name: words.signUpTab, exact: true }).click();
  await expect(page.getByRole("heading", { name: words.signUpTitle })).toBeVisible();
  await expectSpoken(page, language);
  await page.getByLabel(words.fullName).fill("Til Sinov");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(words.password, { exact: true }).fill(`Sinov-${randomUUID()}`);
  await page.getByRole("button", { name: words.signUp, exact: true }).click();
  await page.waitForURL((url) => url.origin === WEB);
  await context.close();
  return email;
}

for (const language of ["ru", "en"] as const) {
  const words = LANGUAGES[language];

  test(`the sign-in page opened from the site in ${language} speaks ${language}`, async ({
    page,
  }) => {
    await page.goto(`${WEB}/${language}/login`);
    await expect(page.getByRole("heading", { name: words.welcome })).toBeVisible();
    expect(new URL(page.url()).origin).toBe(AUTH);
    expect(new URL(page.url()).searchParams.get("ui_locales")).toBe(language);
    await expectSpoken(page, language);

    // The site's switcher: these names, in this order, the current one marked.
    const switcher = page.getByRole("navigation", { name: words.switcher });
    await expect(switcher.getByRole("link")).toHaveText(SWITCHER);
    await expect(switcher.getByRole("link", { name: words.name })).toHaveAttribute(
      "aria-current",
      "true",
    );

    // The next page of the same sign-in keeps the language.
    await page.getByRole("link", { name: words.signUpTab, exact: true }).click();
    await expect(page.getByRole("heading", { name: words.signUpTitle })).toBeVisible();
    await expectSpoken(page, language);
  });

  test(`the password-reset e-mail of a user who chose ${language} arrives in ${language}, even from an Uzbek page`, async ({
    browser,
    request,
  }) => {
    const email = await registerChoosing(browser, language);
    // core-api's welcome follows the same choice: the new profile took the token's language
    // (backend D-199), not the Uzbek page's.
    await mailTo(request, email, words.welcomeSubject);

    // A fresh browser, the Uzbek sign-in page: the e-mail follows the user, not the page.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${WEB}/uz/login`);
    await page.getByRole("link", { name: "Parolni unutdingizmi?" }).click();
    await expect(page.getByRole("heading", { name: "Parolni tiklash" })).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Havolani yuborish" }).click();
    await expect(page.getByRole("heading", { name: "Emailingizni tekshiring" })).toBeVisible();
    await context.close();

    const mail = await mailTo(request, email, words.resetSubject);
    expect(mail.From.Name).toMatch(/KubeSec/);
    expect(mail.HTML).toContain(`<html lang="${language}"`);
    expect(mail.HTML).toContain(words.resetTitle);
    expect(findUzbekLeftovers(mail.Text)).toEqual([]);
    expect(findUzbekLeftovers(mail.HTML.replace(/<[^>]*>/g, " "))).toEqual([]);
    expect(mail.Subject).not.toMatch(SERVER_NAME);
    expect(mail.Text).not.toMatch(SERVER_NAME);
    expect(mail.HTML.replace(/https?:\/\/[^"'\s<]+/g, "")).not.toMatch(SERVER_NAME);
  });
}

/**
 * Signs an existing learner in from the site's Uzbek page; `picked` is chosen on the sign-in
 * page's switcher first. Returns their page on the site.
 */
async function signInPicking(
  browser: Browser,
  { email, password }: { email: string; password: string },
  picked?: Language,
) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${WEB}/uz/login`);
  const words = picked ? LANGUAGES[picked] : { password: "Parol", signIn: "Kirish" };
  if (picked) {
    await page
      .getByRole("navigation", { name: "Til" })
      .getByRole("link", { name: LANGUAGES[picked].name })
      .click();
    await expect(page.getByRole("heading", { name: LANGUAGES[picked].welcome })).toBeVisible();
  }
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(words.password, { exact: true }).fill(password);
  await page.getByRole("button", { name: words.signIn, exact: true }).click();
  await page.waitForURL(`${WEB}/uz/learn`);
  return page;
}

test("an existing account that picks English on the sign-in page is asked once, and keeping Uzbek sticks", async ({
  browser,
}) => {
  const learner = await register(browser, "Taklif");
  await learner.context.close();

  // Frontend D-19.50: asked in English, on the Uzbek page; nothing changed yet.
  const picked = await signInPicking(browser, learner, "en");
  const offer = picked.getByRole("region", { name: "Use English from now on?" });
  await expect(offer).toHaveAttribute("lang", "en");
  await expect(picked.locator("html")).toHaveAttribute("lang", "uz");
  await offer.getByRole("button", { name: "No, keep Uzbek" }).click();
  await expect(offer).toHaveCount(0);
  await picked.reload();
  await expect(picked.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(offer).toHaveCount(0);
  await picked.context().close();

  // Keeping Uzbek gave Keycloak the profile's language back (backend D-218): the next sign-in's
  // token agrees, so nothing is asked.
  const later = await signInPicking(browser, learner);
  await expect(later.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(later.getByRole("region", { name: /English/ })).toHaveCount(0);
  await later.context().close();
});

test("an existing account that picks Russian and says yes moves to Russian", async ({
  browser,
}) => {
  const learner = await register(browser, "Rozi");
  await learner.context.close();
  const page = await signInPicking(browser, learner, "ru");
  const offer = page.getByRole("region", { name: "Перейти на русский язык?" });
  await offer.getByRole("button", { name: "Да, на русском" }).click();
  await page.waitForURL(`${WEB}/ru/learn`);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(offer).toHaveCount(0);
  await page.context().close();
});

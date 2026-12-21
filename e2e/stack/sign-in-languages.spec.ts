import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { collectPageText, findUzbekLeftovers } from "../../packages/i18n/src/leftovers.ts";
import { AUTH, MAIL, WEB } from "./env.ts";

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
    signUp: "Зарегистрироваться",
    resetSubject: "Восстановление пароля — KubeSec.uz",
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
    signUp: "Sign up",
    resetSubject: "Reset your password — KubeSec.uz",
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

type Mail = {
  ID: string;
  Subject: string;
  From: { Name: string; Address: string };
  HTML: string;
  Text: string;
};

/** The message to `address` with this subject, from the mail catcher; waits for it. */
async function mailTo(request: APIRequestContext, address: string, subject: string) {
  const headers = { host: MAIL.host };
  let found: Mail | undefined;
  await expect
    .poll(
      async () => {
        const answer = await request.get(`${MAIL.url}/api/v1/search`, {
          headers,
          params: { query: `to:${address}` },
        });
        const { messages } = (await answer.json()) as { messages: { ID: string }[] };
        for (const { ID } of messages) {
          const message = await request.get(`${MAIL.url}/api/v1/message/${ID}`, { headers });
          const mail = (await message.json()) as Mail;
          if (mail.Subject === subject) {
            found = mail;
            return true;
          }
        }
        return false;
      },
      { message: `an e-mail to ${address}: “${subject}”`, timeout: 30_000 },
    )
    .toBe(true);
  return found!;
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

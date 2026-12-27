import { randomUUID } from "node:crypto";
import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import { BUSY_CODE, GOOD_CODE } from "../api/beta.ts";
import webMessages from "../../apps/web/messages/uz.json" with { type: "json" };
import { ADMIN_URL, API_URL, WEB_BETA_URL, WEB_URL } from "./env.ts";
import { click, covered, expectAccessible, signIn, signInAs, watchErrors } from "./helpers.ts";

/**
 * The closed beta (step 22, backend D-289 to D-293): /register is the site's own form with an
 * invite code, an account that nobody invited gets a page that says so, and administrators make,
 * watch and revoke the codes. The other web server (WEB_URL) shows that nothing changes without
 * the switch.
 */

const TEXT: Record<
  Locale,
  { title: string; code: string; name: string; submit: string; badCode: RegExp; sent: string }
> = {
  uz: {
    title: "Taklif kodi bilan roʻyxatdan oʻting",
    code: "Taklif kodi",
    name: "Ism va familiya",
    submit: "Roʻyxatdan oʻtish",
    badCode: /Taklif kodi yaroqsiz/,
    sent: "Emailingizni tekshiring",
  },
  ru: {
    title: "Регистрация по коду приглашения",
    code: "Код приглашения",
    name: "Имя и фамилия",
    submit: "Зарегистрироваться",
    badCode: /Код приглашения не подходит/,
    sent: "Проверьте почту",
  },
  en: {
    title: "Sign up with an invite code",
    code: "Invite code",
    name: "First and last name",
    submit: "Sign up",
    badCode: /This invite code doesn’t work/,
    sent: "Check your email",
  },
};

const newEmail = () => `beta.${randomUUID().slice(0, 8)}@example.test`;

async function fill(page: Page, locale: Locale, code: string, email: string, name = "Ali Valiyev") {
  const text = TEXT[locale];
  await page.getByLabel(text.code, { exact: true }).fill(code);
  await page.getByLabel(text.name, { exact: true }).fill(name);
  await page.getByRole("textbox", { name: /^Email/ }).fill(email);
}

const send = (page: Page, locale: Locale) =>
  click(page, page.getByRole("button", { name: TEXT[locale].submit, exact: true }));

type SentUp = { body: Record<string, string>; headers: Record<string, string> };
const signUps = async (page: Page, email: string): Promise<SentUp[]> =>
  (await page.request.get(`${API_URL}/e2e/sign-ups?email=${encodeURIComponent(email)}`)).json();

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test(`sign up with a code: ${locale} @${width}`, async ({ page }) => {
      const text = TEXT[locale];
      const errors = watchErrors(page);
      const email = newEmail();
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/register`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expectAccessible(page, width);

      // A code that cannot be used: one text at its field, and nothing typed is lost.
      await fill(page, locale, "XATO-XATO-XATO-XATO", email);
      await send(page, locale);
      await expect(page.getByRole("alert").filter({ hasText: text.badCode })).toBeVisible();
      await expect(page.getByLabel(text.name)).toHaveValue("Ali Valiyev");
      await expect(page.getByRole("textbox", { name: /^Email/ })).toHaveValue(email);
      await expectAccessible(page, width);

      await page.locator('input[name="code"]').fill(GOOD_CODE.toLowerCase());
      await send(page, locale);
      const title = page.getByRole("heading", { level: 1 });
      await expect(title).toHaveText(text.sent);
      await expect(title).toBeFocused();
      await expect(page.getByText(email, { exact: true })).toBeVisible();
      // The page cannot know whether the e-mail came, so it always says how to get another.
      await expect(
        page.getByRole("main").locator(`a[href="/${locale}/forgot-password"]`),
      ).toBeVisible();
      await expectAccessible(page, width);
      // Neither the code nor the address is in the address line.
      expect(new URL(page.url()).search).toBe("");

      const sent = await signUps(page, email);
      expect(sent).toHaveLength(2);
      // The page's language is chosen in the form, and the answer's texts are asked for in it.
      expect(sent[1]?.body).toEqual({
        code: GOOD_CODE.toLowerCase(),
        name: "Ali Valiyev",
        email,
        locale,
      });
      expect(sent[1]?.headers["accept-language"]).toBe(locale);
      errors.expectNone();
    });
  }
}

test("the chosen language, an unusable name and too many tries", async ({ page }) => {
  const email = newEmail();
  await page.goto("/uz/register");
  await fill(page, "uz", BUSY_CODE, email, "Ali <b>");
  await page.getByLabel("Til").selectOption("ru");
  await send(page, "uz");
  await expect(page.getByRole("alert").filter({ hasText: "Ismingizni yozing" })).toBeVisible();
  await expect(page.getByLabel("Til")).toHaveValue("ru");
  await page.locator('input[name="name"]').fill("Ali");
  await send(page, "uz");
  await expect(
    page.getByRole("alert").filter({ hasText: "Hozir juda koʻp urinish" }),
  ).toBeVisible();
  expect((await signUps(page, email))[1]?.body.locale).toBe("ru");
});

test("a forged address does not count: the last entry of X-Forwarded-For does", async ({
  browser,
}) => {
  // As HAProxy hands it over: what the visitor claimed, then the address it saw.
  const context = await browser.newContext({
    baseURL: WEB_BETA_URL,
    extraHTTPHeaders: {
      "x-forwarded-for": "10.9.8.7, 203.0.113.9",
      "x-kubesec-visitor": "10.9.8.7",
      "x-kubesec-web-secret": "guess",
    },
  });
  const page = await context.newPage();
  const email = newEmail();
  // Somebody else is signed in: the sign-up is not sent as theirs.
  await signIn(page);
  await page.goto("/uz/register");
  await fill(page, "uz", GOOD_CODE, email);
  await send(page, "uz");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.uz.sent);
  const [sent] = await signUps(page, email);
  expect(sent?.headers["x-kubesec-visitor"]).toBe("203.0.113.9");
  expect(sent?.headers["x-kubesec-web-secret"]).toBe("e2e-only-not-a-secret-e2e-only-not-a-secret");
  expect(sent?.headers.authorization).toBeUndefined();
  await context.close();
});

test.describe("without the page's script", () => {
  test.use({ javaScriptEnabled: false });

  test("the form is a POST, so the code is never in an address", async ({ page }) => {
    const email = newEmail();
    await page.goto("/uz/register");
    await fill(page, "uz", GOOD_CODE, email);
    await page.getByRole("button", { name: TEXT.uz.submit, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.uz.sent);
    expect(new URL(page.url()).search).toBe("");
    expect(await signUps(page, email)).toHaveLength(1);
  });
});

for (const width of [1440, 390]) {
  test(`the feedback button lies on nothing of the form @${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/uz/register");
    expect(await covered(page, webMessages.feedback.open)).toEqual([]);
    await fill(page, "uz", GOOD_CODE, newEmail());
    await send(page, "uz");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.uz.sent);
    expect(await covered(page, webMessages.feedback.open)).toEqual([]);
  });
}

test("every way to register leads to the form; signing in is as before", async ({ page }) => {
  for (const [start, lands] of [
    ["/auth/start?mode=register&locale=ru", "/ru/register"],
    ["/auth/start?mode=register&locale=uz", "/uz/register"],
  ] as const) {
    // A path without a host: behind a proxy the server does not know its public address.
    const answer = await page.request.get(start, { maxRedirects: 0 });
    expect(answer.headers().location, start).toBe(lands);
    await page.goto(start);
    expect(new URL(page.url()).pathname, start).toBe(lands);
  }
  await page.goto("/uz");
  await click(page, page.locator('a[href="/uz/register"]:visible').first());
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TEXT.uz.title);
  await signIn(page);
  await expect(page).toHaveURL(`${WEB_BETA_URL}/uz/learn`);
});

test("an account that nobody invited is told so and can leave", async ({ page }) => {
  for (const locale of locales) {
    await page.context().clearCookies();
    await signInAs(page, `uninvited.${randomUUID().slice(0, 8)}@example.test`);
    await page.goto(`/${locale}/login?callbackUrl=/${locale}/learn`);
    await page.waitForURL((url) => url.search === "?error=invite");
    expect(new URL(page.url()).pathname).toBe(`/${locale}/login`);
    const main = page.getByRole("main");
    await expect(main.getByRole("alert")).toBeVisible();
    await expect(main.locator(`a[href="/${locale}/register"]`)).toBeVisible();
    await expectAccessible(page, 1440);
  }
  await click(page, page.getByRole("button", { name: "Sign out", exact: true }));
  await page.waitForURL((url) => url.pathname === "/en");
});

test("without the switch /register goes to the identity server as before", async ({ page }) => {
  const asked = page.waitForRequest((request) =>
    request.url().includes("/protocol/openid-connect/"),
  );
  await signInAs(page, newEmail());
  await page.goto(`${WEB_URL}/uz/register`);
  expect(new URL((await asked).url()).searchParams.get("prompt")).toBe("create");
});

test.describe("admin", () => {
  test.use({ baseURL: ADMIN_URL });

  test("codes: make one, see it once, and revoke it", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { app: "admin", to: "/users" });
    await click(page, page.getByRole("link", { name: "Taklif kodlari", exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Taklif kodlari");
    const table = page.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(5);
    for (const status of ["Faol", "Toʻliq ishlatilgan", "Muddati tugagan", "Bekor qilingan"]) {
      await expect(table.getByText(status, { exact: true })).toBeVisible();
    }
    // The beta is on: nothing to warn about.
    await expect(page.getByText("Yopiq beta oʻchirilgan")).toHaveCount(0);

    await click(page, page.getByRole("link", { name: "+ Yangi kod" }));
    await page.getByLabel("Kim uchun").fill("Yanvar guruhi");
    await page.getByLabel("Nechta hisob uchun").fill("25");
    await page.getByLabel("Necha kun amal qiladi").fill("7");
    await click(page, page.getByRole("button", { name: "Kod yaratish" }));
    await expect(page.getByText(GOOD_CODE, { exact: true })).toBeVisible();
    await expect(page.getByText("u boshqa koʻrsatilmaydi")).toBeVisible();
    await expectAccessible(page, 1440);

    await click(page, page.getByRole("link", { name: "Kodlar roʻyxatiga" }));
    const row = table.getByRole("row").filter({ hasText: "Yanvar guruhi" });
    await expect(row).toContainText("0 / 25");
    await expect(page.getByText(GOOD_CODE)).toHaveCount(0);
    await click(page, row.getByRole("link", { name: "Yanvar guruhi" }));
    await expect(page.getByText("hali hech kim roʻyxatdan oʻtmagan")).toBeVisible();

    await click(page, page.getByRole("button", { name: "Kodni bekor qilish" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Ochilgan hisoblar ishlashda davom etadi");
    await click(page, dialog.getByRole("button", { name: "Kodni bekor qilish" }));
    await expect(page.getByText("Bekor qilingan", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Kodni bekor qilish" })).toHaveCount(0);
    errors.expectNone();
  });

  test("a code's page lists who came in with it", async ({ page }) => {
    await signIn(page, { app: "admin", to: "/users/invites" });
    await click(page, page.getByRole("link", { name: "DevSecOps guruhi, dekabr" }));
    const table = page.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(3);
    await click(page, table.getByRole("link").first());
    await page.waitForURL(/\/users\/[0-9a-f-]{36}$/);
    const missing = await page.goto("/users/invites/00000000-0000-7000-8000-00000000ffff");
    expect(missing?.status()).toBe(404);
  });

  test("with the beta off the page says that nobody needs a code", async ({ page }) => {
    await signIn(page, { app: "admin", to: "/users/invites", role: "admin-open" });
    await expect(page.getByText("Yopiq beta oʻchirilgan")).toBeVisible();
    await page.goto("/settings");
    await expect(page.getByText("Faqat taklif bilan roʻyxatdan oʻtish (yopiq beta)")).toBeVisible();
  });
});

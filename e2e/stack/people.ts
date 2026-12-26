import { randomUUID } from "node:crypto";
import { expect, type Browser, type BrowserContextOptions } from "@playwright/test";
import { ADMIN, DEV_PASSWORD, WEB, freshStaffCode } from "./env.ts";

/** People of the stack tests, each in a browser context of their own. */

/**
 * Registers a new learner through the identity server's page and lands on the dashboard. Their
 * display name is "<name> Sinov". `options` are for the browser context (a HAR file, a language).
 */
export async function register(
  browser: Browser,
  name: string,
  options: BrowserContextOptions = {},
) {
  const context = await browser.newContext({ ...options, baseURL: WEB });
  const page = await context.newPage();
  const email = `${name.toLowerCase()}.${randomUUID().slice(0, 8)}@kubesec.example`;
  const password = `Sinov-${randomUUID()}`;
  await page.goto(WEB);
  await page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }).click();
  await page.getByLabel("Ism familiya").fill(`${name} Sinov`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parol", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Roʻyxatdan oʻtish" }).click();
  await page.waitForURL(`${WEB}/uz/learn`);
  return { context, page, email, password };
}

/**
 * Signs a seeded staff login in to web or to the admin app (`teacher@`, `moderator@` or
 * `admin@kubesec.example`, from kubesec-deploy's keycloak/dev-users.json). Staff sign in with a
 * one-time code, which costs up to 30 s (see `freshStaffCode`). `options` are for the browser
 * context.
 */
export async function signInStaff(
  browser: Browser,
  email: string,
  app: "web" | "admin" = "web",
  options: BrowserContextOptions = {},
) {
  const home = app === "web" ? WEB : ADMIN;
  const context = await browser.newContext({ ...options, baseURL: home });
  const page = await context.newPage();
  if (app === "web") {
    await page.goto(`${WEB}/login`);
  } else {
    await page.goto(ADMIN);
    await page.getByRole("button", { name: "Kirish", exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  // The code's page speaks the profile's language, which an interrupted run may have left
  // Russian or English: back to Uzbek with the page's own language links.
  const codePage = page.getByRole("heading", { name: "Bir martalik kodni kiriting" });
  await expect(page.getByRole("textbox").nth(5)).toBeVisible();
  if (!(await codePage.isVisible())) {
    await page.getByRole("link", { name: "Oʻzbekcha", exact: true }).click();
  }
  await expect(codePage).toBeVisible();
  const code = await freshStaffCode();
  await page.getByLabel("Kod raqami").first().click();
  await page.keyboard.type(code);
  await page.getByRole("button", { name: "Tasdiqlash" }).click();
  await page.waitForURL(
    (url) =>
      url.origin === home &&
      // web's pages are under /uz, /ru or /en since step 19 (D-19.10); admin's are not.
      !/^(\/(uz|ru|en))?\/(login|signin)(\/|$)/.test(url.pathname),
  );
  return { context, page };
}

type Staff = Awaited<ReturnType<typeof signInStaff>>;
const signedIn = new Map<string, Staff>();

/**
 * As `signInStaff`, but once per login and app for the tests of a file that share the person:
 * later calls get the same context and page, while that page is open (`options` count the first
 * time only). A staff sign-in costs up to 30 s.
 */
export async function staffOnce(
  browser: Browser,
  email: string,
  app: "web" | "admin" = "web",
  options: BrowserContextOptions = {},
) {
  const key = `${email} ${app}`;
  const known = signedIn.get(key);
  if (known && !known.page.isClosed()) return known;
  const made = await signInStaff(browser, email, app, options);
  signedIn.set(key, made);
  return made;
}

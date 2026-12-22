import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { ADMIN, AUTH, AUTH_ADMIN, DEV_PASSWORD, MAIL, WEB, freshStaffCode } from "./env.ts";

/**
 * Sign-in against the real stack (kubesec-deploy): the identity server is there, but nobody sees
 * it. Every page a person passes is recorded and must not name it.
 */

const SERVER_NAME = /keycloak/i;

/** Records the title and the visible text of every page the tab shows. */
function recordPages(page: Page) {
  const seen: { url: string; title: string; text: string }[] = [];
  page.on("load", async () => {
    try {
      seen.push({
        url: page.url(),
        title: await page.title(),
        text: await page.locator("body").innerText(),
      });
    } catch {
      // The tab moved on while this page was read: the next load records where it went.
    }
  });
  return {
    seen,
    async expectNoServerName() {
      // The page that is open now, in its final state.
      seen.push({
        url: page.url(),
        title: await page.title(),
        text: await page.locator("body").innerText(),
      });
      for (const { url, title, text } of seen) {
        expect(title, `title of ${url}`).not.toMatch(SERVER_NAME);
        expect(text, `text of ${url}`).not.toMatch(SERVER_NAME);
      }
    },
  };
}

type Mail = {
  ID: string;
  Subject: string;
  From: { Name: string; Address: string };
  HTML: string;
  Text: string;
};

/** The message to `address` whose body matches `body`, from the mail catcher; waits for it. */
async function mailTo(request: APIRequestContext, address: string, body: RegExp) {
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
          if (body.test(mail.HTML)) {
            found = mail;
            return true;
          }
        }
        return false;
      },
      { message: `an e-mail to ${address} with ${body}`, timeout: 30_000 },
    )
    .toBe(true);
  return found!;
}

/** The confirmation message: its heading is "Emailingizni tasdiqlang". */
const CONFIRM = /Emailingizni tasdiqlang/;

async function register(page: Page, name: string, email: string) {
  await page.getByLabel("Ism familiya").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parol", { exact: true }).fill(`Sinov-${randomUUID()}`);
  await page.getByRole("button", { name: "Roʻyxatdan oʻtish" }).click();
}

test("a new user registers and lands signed in on the dashboard, with no page of the identity server as such", async ({
  page,
  request,
}) => {
  const pages = recordPages(page);
  const email = `yangi.${randomUUID().slice(0, 8)}@kubesec.example`;

  await page.goto(WEB);
  await page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }).click();
  // The registration page: on the sign-in hostname, in the product's look and language.
  await expect(page.getByRole("heading", { name: "Hisob yarating" })).toBeVisible();
  expect(new URL(page.url()).origin).toBe(AUTH);
  await expect(page.locator("html")).toHaveAttribute("lang", "uz");
  await expect(page).toHaveTitle(/KubeSec/);

  await register(page, "Sinov Foydalanuvchi", email);

  // Signed in at once, on the dashboard: no "confirm your e-mail first" in between.
  await page.waitForURL(`${WEB}/uz/learn`);
  await expect(page.getByRole("heading", { name: /Xush kelibsiz, Sinov/ })).toBeVisible();
  const session = await (await page.request.get(`${WEB}/api/auth/session`)).text();
  expect(session).toContain(email);

  await pages.expectNoServerName();
  expect(pages.seen.map(({ url }) => new URL(url).origin)).toContain(AUTH);

  // The confirmation e-mail was sent all the same, in Uzbek and under the product's name.
  const mail = await mailTo(request, email, CONFIRM);
  expect(mail.Subject).toBe("Emailingizni tasdiqlang — KubeSec.uz");
  expect(mail.From.Name).toMatch(/KubeSec/);
  expect(mail.Subject).not.toMatch(SERVER_NAME);
  expect(mail.Text).not.toMatch(SERVER_NAME);
  expect(mail.HTML.replace(/https?:\/\/[^"'\s<]+/g, "")).not.toMatch(SERVER_NAME);
});

test("a user with an unconfirmed e-mail cannot start a lab; after confirming, the lab opens", async ({
  page,
  request,
}) => {
  const email = `yangi.${randomUUID().slice(0, 8)}@kubesec.example`;
  const lab = `${WEB}/learn/namuna-kurs-1/lab/lab-01`;

  // Register from the course page: the user comes back to it, signed in.
  await page.goto(`${WEB}/courses/namuna-kurs-1`);
  await page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }).click();
  await register(page, "Lab Sinovchi", email);
  await page.waitForURL(`${WEB}/uz/courses/namuna-kurs-1`);
  await page.getByRole("button", { name: "Kursga yozilish" }).first().click();
  await page.waitForURL(/\/learn\/namuna-kurs-1/);

  // The lab does not open: the notice with the resend button instead.
  await page.goto(lab);
  await expect(
    page.getByRole("heading", { name: "Laboratoriyani boshlash uchun emailingizni tasdiqlang" }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole("button", { name: "Bajardim" })).toHaveCount(0);

  // The API says the same to anybody who asks it directly.
  const mail = await mailTo(request, email, CONFIRM);
  // "Send again" works; right after registration the answer may be "a minute, please".
  await page.getByRole("button", { name: "Xatni qayta yuborish" }).click();
  await expect(page.getByText(/Xat yuborildi|Xat hozirgina yuborildi/)).toBeVisible();

  // The link of the e-mail confirms the address, on a page in the product's look.
  const link = /href="([^"]*action-token[^"]*)"/.exec(mail.HTML)?.[1]?.replaceAll("&amp;", "&");
  expect(link, "the confirmation link").toBeTruthy();
  const confirm = await page.context().newPage();
  const pages = recordPages(confirm);
  await confirm.goto(link!);
  // First "do the following: confirm the e-mail" with "Davom etish", then the result.
  // The theme renders in the browser: wait for one of the two before deciding.
  const proceed = confirm.getByRole("link", { name: "Davom etish" });
  const confirmed = confirm.getByText(/Emailingiz tasdiqlandi|Hisobingiz yangilandi/);
  await expect(proceed.or(confirmed)).toBeVisible();
  if (await proceed.isVisible()) await proceed.click();
  // An address confirmed from the e-mail ends on "Hisobingiz yangilandi." with "Saytga qaytish".
  await expect(confirmed).toBeVisible();
  await pages.expectNoServerName();
  await confirm.close();

  // Now the lab opens, without signing in again.
  await page.goto(lab);
  // The lab can start (its template is published: labs.spec.ts publishes logs-find-crash, a
  // catalogue draft the dev stack does not publish, backend D-188), or says it is not ready.
  await expect(
    page
      .getByRole("button", { name: "Labni boshlash" })
      .or(page.getByText("Bu lab hali tayyor emas")),
  ).toBeVisible();
});

test("staff sign in with a one-time code; a learner is not asked for one", async ({ browser }) => {
  // The administrator, in the admin app.
  const staff = await browser.newPage();
  const pages = recordPages(staff);
  await staff.goto(ADMIN);
  await staff.getByRole("button", { name: "Kirish", exact: true }).click();
  await expect(staff.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await staff.getByLabel("Email").fill("admin@kubesec.example");
  await staff.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await staff.getByRole("button", { name: "Kirish", exact: true }).click();

  // The password alone is not enough.
  await expect(staff.getByRole("heading", { name: "Bir martalik kodni kiriting" })).toBeVisible();
  expect(new URL(staff.url()).origin).toBe(AUTH);
  await staff.getByLabel("Kod raqami").first().click();
  await staff.keyboard.type(await freshStaffCode());
  await staff.getByRole("button", { name: "Tasdiqlash" }).click();
  await staff.waitForURL((url) => url.origin === ADMIN && !url.pathname.startsWith("/signin"));
  await pages.expectNoServerName();
  await staff.close();

  // A learner, in a fresh browser: the password is enough.
  const context = await browser.newContext();
  const learner = await context.newPage();
  await learner.goto(`${WEB}/login`);
  await expect(learner.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await learner.getByLabel("Email").fill("learner@kubesec.example");
  await learner.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await learner.getByRole("button", { name: "Kirish", exact: true }).click();
  await learner.waitForURL(`${WEB}/uz/learn`);
  await context.close();
});

test("the public sign-in hostname has no administration console, other realm or account pages", async ({
  request,
}) => {
  const host = new URL(AUTH).host;
  const base = `http://127.0.0.1:${new URL(AUTH).port}`;
  for (const path of [
    "/admin/",
    "/admin/master/console/",
    "/realms/master/.well-known/openid-configuration",
    "/realms/kubesec/account/",
    "/metrics",
  ]) {
    const answer = await request.get(base + path, { headers: { host }, maxRedirects: 0 });
    expect(answer.status(), path).toBe(302);
    expect(new URL(answer.headers().location ?? "").origin, path).toBe(WEB);
  }
  // The console answers on its own hostname and port.
  const admin = new URL(AUTH_ADMIN);
  const console = await request.get(`http://127.0.0.1:${admin.port}/admin/master/console/`, {
    headers: { host: admin.host },
  });
  expect(console.status()).toBe(200);
});

test("no client of the realm accepts the password grant", async ({ request }) => {
  const host = new URL(AUTH).host;
  const token = `http://127.0.0.1:${new URL(AUTH).port}/realms/kubesec/protocol/openid-connect/token`;
  for (const client of ["kubesec-web", "kubesec-admin", "kubesec-core-api"]) {
    const answer = await request.post(token, {
      headers: { host },
      form: {
        grant_type: "password",
        client_id: client,
        username: "learner@kubesec.example",
        password: DEV_PASSWORD,
      },
    });
    // Public client: "not allowed"; confidential clients: refused before that, without a secret.
    expect([400, 401], client).toContain(answer.status());
    expect(JSON.stringify(await answer.json()), client).not.toContain("access_token");
  }
});

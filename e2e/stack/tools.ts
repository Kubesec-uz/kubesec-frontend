import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { ADMIN, API, AUTH, MAIL, WEB } from "./env.ts";

/**
 * What the step specs of the stack share: the apps' texts in three languages, small locators,
 * SQL through `KUBESEC_STACK_PSQL`, a real PNG, the admin app's language, a learner's confirmed
 * e-mail and an access token of whoever is signed in.
 */

export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const ADMIN_T = { uz: adminUz, ru: adminRu, en: adminEn };
export const WEB_T = { uz: webUz, ru: webRu, en: webEn };
export const MENU: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };
export const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const PSQL = process.env.KUBESEC_STACK_PSQL;

/** A message with its `{arguments}` filled in. */
export const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
/** The text of a message before its first `{argument}`. */
export const start = (message: string) => message.split("{")[0] ?? message;
export const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A field by the start of its label (a hint or an error may follow it). */
export const field = (within: Locator, label: string) =>
  within.getByLabel(new RegExp(`^${escaped(label)}`));
/** "2026-12-23T14:05" in Tashkent time (UTC+5), `minutes` from now. */
export const tashkent = (minutes: number) =>
  new Date(Date.now() + (minutes + 5 * 60) * 60_000).toISOString().slice(0, 16);

/** Rows of a query (see the file's comment). */
export function sql(query: string) {
  if (!PSQL) throw new Error("KUBESEC_STACK_PSQL is not set");
  return execFileSync("sh", ["-c", PSQL], { input: query, encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("|"));
}

/**
 * A real PNG, `side` pixels wide and high: of one colour, or of `noise`, which does not compress
 * (three bytes a pixel: 740 pixels a side is a file of about 1.6 MiB).
 */
export function png(side: number, noise = false) {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = () =>
    Buffer.concat([Buffer.from([0]), noise ? randomBytes(side * 3) : Buffer.alloc(side * 3, 0x3c)]);
  const pixels = Buffer.concat(Array.from({ length: side }, row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** A panel of an admin page: a section named by its heading, which has the id. */
export const panel = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

/** Clicks and waits for the Server Action's answer (a POST to the page). */
export async function act(page: Page, target: Locator) {
  const answered = page.waitForResponse((response) => response.request().method() === "POST");
  await target.click();
  await answered;
}

/** The admin app's own language (the profile's), chosen in its menu. */
export async function speak(page: Page, language: Locale) {
  await page.goto(ADMIN);
  if ((await page.locator("html").getAttribute("lang")) === language) return;
  await page.getByRole("complementary").getByRole("button").click();
  await page
    .getByRole("menu")
    .getByRole("menuitemradio", { name: MENU[language], exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

/** Confirms the address of a new learner with the link of the identity server's e-mail. */
export async function confirmEmail(page: Page, request: APIRequestContext, email: string) {
  const headers = { host: MAIL.host };
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const answer = await request.get(`${MAIL.url}/api/v1/search`, {
          headers,
          params: { query: `to:${email}` },
        });
        const { messages } = (await answer.json()) as { messages: { ID: string }[] };
        for (const { ID } of messages) {
          const message = await request.get(`${MAIL.url}/api/v1/message/${ID}`, { headers });
          const { HTML } = (await message.json()) as { HTML: string };
          link = /href="([^"]*action-token[^"]*)"/.exec(HTML)?.[1]?.replaceAll("&amp;", "&");
          if (link) return true;
        }
        return false;
      },
      { message: `the confirmation e-mail to ${email}`, timeout: 30_000 },
    )
    .toBe(true);
  const confirm = await page.context().newPage();
  await confirm.goto(link!);
  const proceed = confirm.getByRole("link", { name: "Davom etish" });
  const confirmed = confirm.getByText(/Emailingiz tasdiqlandi|Hisobingiz yangilandi/);
  await expect(proceed.or(confirmed)).toBeVisible();
  if (await proceed.isVisible()) await proceed.click();
  await expect(confirmed).toBeVisible();
  await confirm.close();
}

/**
 * An access token of the person signed in on `page`, as the web app gets one: the identity
 * server has no password grant, so this is the authorization code flow of the public client
 * `kubesec-web`, with the code read from the identity server's redirect.
 */
export async function accessToken(page: Page, request: APIRequestContext) {
  const verifier = randomBytes(32).toString("base64url");
  const redirect = `${WEB}/api/auth/callback/keycloak`;
  const authorize = new URL(`${AUTH}/realms/kubesec/protocol/openid-connect/auth`);
  authorize.search = new URLSearchParams({
    client_id: "kubesec-web",
    response_type: "code",
    scope: "openid",
    redirect_uri: redirect,
    state: randomUUID(),
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  // The web app's callback refuses a return it did not start (no state cookie) before it would
  // use the code, so the code is still good here.
  const returned = page.waitForRequest((sent) => sent.url().startsWith(`${redirect}?`));
  await page.goto(authorize.toString());
  const code = new URL((await returned).url()).searchParams.get("code") ?? "";
  expect(code, "the authorization code").not.toBe("");
  const answer = await request.post(`${API.url}/realms/kubesec/protocol/openid-connect/token`, {
    headers: { host: new URL(AUTH).host },
    form: {
      grant_type: "authorization_code",
      client_id: "kubesec-web",
      code,
      redirect_uri: redirect,
      code_verifier: verifier,
    },
  });
  expect(answer.status(), "the token request").toBe(200);
  return ((await answer.json()) as { access_token: string }).access_token;
}

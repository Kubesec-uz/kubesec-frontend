import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { ADMIN, API, AUTH, BILLING, MAIL, WEB } from "./env.ts";
import { terminalRows } from "./lab-page.ts";
import { register, signInStaff } from "./people.ts";

/**
 * Step 20 against the running stack, in Uzbek, Russian and English: the pricing notice, the
 * About page edited in the admin app (drafts, an image in the object store, publishing, history)
 * and a CTF event from its making to the monitor, with core-api, the worker and the fake lab
 * driver behind the pages.
 *
 * What only the database shows (a learner's own flag of an instance challenge, KUBE points, the
 * audit log, that no flag is stored in plain) is read with `KUBESEC_STACK_PSQL`: a shell command
 * that takes SQL on stdin and prints unaligned rows with `|` between the columns, for example
 * `docker compose exec -T postgres psql -q -U kubesec -d kubesec -At -F '|' -f -` in
 * kubesec-deploy. Without it those tests are skipped.
 *
 * The run leaves its challenges and one event behind (an event that has started cannot be taken
 * back); the About page ends with the text it had.
 */

const LOCALES = ["uz", "ru", "en"] as const;
type Locale = (typeof LOCALES)[number];
const ADMIN_T = { uz: adminUz, ru: adminRu, en: adminEn };
const WEB_T = { uz: webUz, ru: webRu, en: webEn };
const MENU: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PSQL = process.env.KUBESEC_STACK_PSQL;

/** A message with its `{arguments}` filled in. */
const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
/** The text of a message before its first `{argument}`. */
const start = (message: string) => message.split("{")[0] ?? message;
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A field by the start of its label (a hint or an error may follow it). */
const field = (within: Locator, label: string) =>
  within.getByLabel(new RegExp(`^${escaped(label)}`));
/** "2026-12-23T14:05" in Tashkent time (UTC+5), `minutes` from now. */
const tashkent = (minutes: number) =>
  new Date(Date.now() + (minutes + 5 * 60) * 60_000).toISOString().slice(0, 16);

/** Rows of a query (see the file's comment). */
function sql(query: string) {
  if (!PSQL) throw new Error("KUBESEC_STACK_PSQL is not set");
  return execFileSync("sh", ["-c", PSQL], { input: query, encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("|"));
}

/** A real PNG of one colour, `side` pixels wide and high. */
function png(side: number) {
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
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(side * 3, 0x3c)]);
  const pixels = Buffer.concat(Array.from({ length: side }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** A panel of an admin page: a section named by its heading, which has the id. */
const panel = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

/** Clicks and waits for the Server Action's answer (a POST to the page). */
async function act(page: Page, target: Locator) {
  const answered = page.waitForResponse((response) => response.request().method() === "POST");
  await target.click();
  await answered;
}

// --- people ------------------------------------------------------------------------------------

/** Where the browsers' traffic is kept for the last test, which looks for flags in it. */
const records = mkdtempSync(join(tmpdir(), "kubesec-step20-"));
const consoles: string[] = [];
const hars: string[] = [];

function recorded(name: string) {
  const path = join(records, `${name}.har`);
  hars.push(path);
  return { recordHar: { path, content: "embed" as const } };
}

function listen(context: BrowserContext) {
  context.on("console", (message) => consoles.push(message.text()));
}

let staff: { context: BrowserContext; page: Page } | undefined;

/** The seeded administrator in the admin app: one sign-in for the whole file. */
async function administrator(browser: Browser) {
  if (!staff) {
    staff = await signInStaff(browser, "admin@kubesec.example", "admin", recorded("admin"));
    listen(staff.context);
  }
  return staff.page;
}

/** The admin app's own language (the profile's), chosen in its menu. */
async function speak(page: Page, language: Locale) {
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
async function confirmEmail(page: Page, request: APIRequestContext, email: string) {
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
async function accessToken(page: Page, request: APIRequestContext) {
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

// --- pricing -----------------------------------------------------------------------------------

test.describe("pricing", () => {
  test.skip(BILLING, "the stack sells plans: the notice is not shown");

  for (const locale of LOCALES) {
    test(`${locale}: the page says "coming soon", is not indexed, and its links have the badge`, async ({
      page,
    }) => {
      const text = WEB_T[locale].pricing.soon;
      const response = await page.goto(`${WEB}/${locale}/pricing`);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(text.title);
      await expect(main.getByText(text.lead, { exact: true })).toBeVisible();
      // No plan, no price, no checkout: one button, to the sign-up page.
      await expect(main.getByRole("article")).toHaveCount(0);
      await expect(main).not.toContainText(/\d/);
      await expect(main.getByRole("link")).toHaveCount(1);
      await expect(main.getByRole("link")).toHaveText(text.signUp);
      await expect(main.getByRole("link")).toHaveAttribute("href", `/${locale}/register`);
      await expect(page.locator(`a[href*="/checkout"]`)).toHaveCount(0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page).toHaveTitle(new RegExp(escaped(text.title)));
      for (const nav of [page.getByRole("banner"), page.getByRole("contentinfo")]) {
        const link = nav.locator(`a[href="/${locale}/pricing"]`).first();
        await expect(link).toContainText(text.title);
      }
      const sitemap = await (await page.request.get(`${WEB}/sitemap.xml`)).text();
      expect(sitemap).toContain(`${WEB}/${locale}/courses`);
      expect(sitemap).not.toContain("/pricing");
    });
  }
});

// --- the About page ----------------------------------------------------------------------------

/** The editor's texts in the admin's language, and the parts of the page the tests use. */
function editor(page: Page, ui: Locale) {
  const t = ADMIN_T[ui].pages;
  const main = page.getByRole("main");
  return {
    t,
    main,
    block: (n: number, type: keyof typeof t.types) =>
      main.getByRole("group", {
        name: fill(t.blocks.label, { n, type: t.types[type] }),
        exact: true,
      }),
    blocks: main.locator("[data-block]"),
    async add(type: keyof typeof t.types) {
      await main.getByLabel(t.blocks.addType).selectOption(type);
      await main.getByRole("button", { name: t.blocks.add, exact: true }).click();
    },
    async publish() {
      await main.getByRole("button", { name: t.editor.publish, exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(t.editor.publishConfirm.title);
      await dialog
        .getByRole("button", { name: t.editor.publishConfirm.action, exact: true })
        .click();
      await expect(dialog).toHaveCount(0);
    },
    preview: main.locator("section", {
      has: page.getByRole("heading", { name: t.preview.title, exact: true }),
    }),
    history: main.locator("section", {
      has: page.getByRole("heading", { name: t.history.title, exact: true }),
    }),
    status: main.getByTestId("page-status"),
    said: (text: string) => main.getByRole("status").filter({ hasText: text }),
  };
}

test.describe("the About page", () => {
  test.describe.configure({ mode: "serial" });

  for (const language of LOCALES) {
    test(`${language}: the seeded page, a draft with an image, publishing and the history`, async ({
      browser,
      request,
    }) => {
      test.setTimeout(240_000);
      const page = await administrator(browser);
      const reader = await browser.newPage({ baseURL: WEB });
      const before = WEB_T[language].about.title;
      const title = `E2E ${language} ${randomUUID().slice(0, 8)}`;
      const alt = `E2E rasm ${language}`;

      // Readers get the seeded text, which is the text the page had before it was editable.
      await reader.goto(`${WEB}/${language}/about`);
      await expect(reader.getByRole("heading", { level: 1 })).toHaveText(before);
      await expect(reader.getByRole("note")).toHaveCount(0);
      await expect(
        reader.getByRole("heading", { level: 2, name: WEB_T[language].about.teamTitle }),
      ).toBeVisible();

      // The list and the editor, in the administrator's language.
      await speak(page, language);
      const { t, main, block, blocks, add, publish, preview, history, status, said } = editor(
        page,
        language,
      );
      await page.goto(`${ADMIN}/content/pages`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      for (const other of LOCALES) {
        await expect(main.locator(`[data-language="${other}"]`)).toContainText(t.state.published);
      }
      await main.locator(`[data-language="${language}"]`).getByRole("link").click();
      await expect(page).toHaveURL(`${ADMIN}/content/pages/about/${language}`);
      // A draft an interrupted run left would be in the way.
      const discard = main.getByRole("button", { name: t.editor.discard, exact: true });
      await expect(status).toBeVisible();
      if (await discard.isVisible()) {
        await discard.click();
        await page
          .getByRole("dialog")
          .getByRole("button", { name: t.editor.discardConfirm.action, exact: true })
          .click();
        await expect(said(t.editor.discarded)).toBeVisible();
      }
      const number = Number(/\d+/.exec(await status.innerText())?.[0]);
      await expect(status).toHaveText(fill(t.editor.status.published, { number }));
      const count = await blocks.count();
      const heroTitle = block(1, "hero").getByLabel(t.fields.title, { exact: true });
      await expect(heroTitle).toHaveValue(before);
      await expect(heroTitle).toHaveAttribute("lang", language);

      // A new title and an image, which goes to the object store through core-api.
      await heroTitle.fill(title);
      await add("image");
      const image = block(count + 1, "image");
      const picture = png(16);
      await image
        .locator('input[type="file"]')
        .setInputFiles({ name: "kvadrat.png", mimeType: "image/png", buffer: picture });
      const shown = image.locator("img");
      await expect(shown).toHaveAttribute("src", new RegExp(`^/api/media/${UUID}$`));
      const media = (await shown.getAttribute("src"))!.split("/").pop()!;
      await field(image, t.fields.alt).fill(alt);

      // The preview is the public renderer, fed with the form.
      await expect(preview.getByRole("heading", { name: title })).toBeVisible();
      await expect(preview.getByRole("img", { name: alt })).toBeVisible();

      await main.getByRole("button", { name: t.editor.saveDraft, exact: true }).click();
      await expect(said(t.editor.saved)).toBeVisible();
      await expect(status).toHaveText(fill(t.editor.status.publishedDraft, { number }));

      // A draft changes nothing for readers.
      await reader.goto(`${WEB}/${language}/about`);
      await expect(reader.getByRole("heading", { level: 1 })).toHaveText(before);

      // Published: the very next request of a reader has the new page.
      await publish();
      await expect(said(t.editor.published)).toBeVisible();
      await expect(status).toHaveText(fill(t.editor.status.published, { number: number + 1 }));
      const published = Date.now();
      await reader.goto(`${WEB}/${language}/about`);
      await expect(reader.getByRole("heading", { level: 1 })).toHaveText(title, { timeout: 3000 });
      expect(Date.now() - published).toBeLessThan(10_000);
      const content = reader.getByRole("main");
      const onSite = content.getByRole("img", { name: alt });
      await expect(onSite).toHaveAttribute("src", `/api/media/${media}`);
      await onSite.scrollIntoViewIfNeeded();
      await expect
        .poll(() => onSite.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBe(16);
      await expect(reader.getByRole("note")).toHaveCount(0);
      // The fixed part of the route stays below the blocks.
      await expect(
        content.getByRole("heading", { level: 2, name: WEB_T[language].about.contactTitle }),
      ).toBeVisible();

      // The image's bytes are the uploaded ones, from both apps and from core-api, without a
      // session; its type is the one core-api read from the file.
      for (const [address, headers] of [
        [`${WEB}/api/media/${media}`, {}],
        [`${ADMIN}/api/media/${media}`, {}],
        [`${API.url}/api/v1/media/${media}`, { host: API.host }],
      ] as const) {
        const answer = await request.get(address, { headers });
        expect(answer.status(), address).toBe(200);
        expect(answer.headers()["content-type"], address).toBe("image/png");
        expect(answer.headers()["cache-control"], address).toContain("immutable");
        expect(answer.headers()["x-content-type-options"], address).toBe("nosniff");
        expect((await answer.body()).equals(picture), address).toBe(true);
      }

      // History: the version readers had before is restored into the draft, then published.
      const rows = history.locator("tbody tr");
      await expect(rows.first()).toContainText(t.state.published);
      await expect(rows.nth(1)).toContainText(t.state.superseded);
      await history
        .getByRole("button", { name: fill(t.history.restoreName, { number }), exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      await dialog
        .getByRole("button", { name: t.history.restoreConfirm.action, exact: true })
        .click();
      await expect(dialog).toHaveCount(0);
      await expect(said(fill(t.editor.restored, { number }))).toBeVisible();
      await expect(heroTitle).toHaveValue(before);
      await expect(blocks).toHaveCount(count);
      await expect(status).toHaveText(fill(t.editor.status.publishedDraft, { number: number + 1 }));
      // Restoring publishes nothing.
      await reader.goto(`${WEB}/${language}/about`);
      await expect(reader.getByRole("heading", { level: 1 })).toHaveText(title);
      await publish();
      await expect(status).toHaveText(fill(t.editor.status.published, { number: number + 2 }));
      await reader.goto(`${WEB}/${language}/about`);
      await expect(reader.getByRole("heading", { level: 1 })).toHaveText(before, {
        timeout: 3000,
      });
      await expect(reader.getByRole("img", { name: alt })).toHaveCount(0);
      await reader.close();
    });
  }

  test("Russian without a published version: readers get the Uzbek page and are told so", async ({
    browser,
  }) => {
    test.skip(!PSQL, "needs KUBESEC_STACK_PSQL: no route takes a published version back");
    // core-api keeps a page's answer for up to 60 s when nothing was published meanwhile.
    test.setTimeout(240_000);
    const reader = await browser.newPage({ baseURL: WEB });
    const page = await administrator(browser);
    await speak(page, "uz");
    const { t, main, publish, history, status } = editor(page, "uz");
    // What publishing does to the version before, done to the newest one: the database lets a
    // published version be replaced and nothing else, so the way back is the editor's.
    sql(
      "UPDATE catalog.page_revisions SET state = 'superseded' WHERE slug = 'about' " +
        "AND locale = 'ru' AND state = 'published' RETURNING id;",
    );
    try {
      const note = reader.getByRole("note");
      await expect(async () => {
        await reader.goto(`${WEB}/ru/about`);
        await expect(note).toHaveText(WEB_T.ru.about.fallback, { timeout: 1000 });
      }).toPass({ timeout: 90_000, intervals: [5000] });
      const heading = reader.getByRole("heading", { level: 1 });
      await expect(heading).toHaveText(WEB_T.uz.about.title);
      expect(await heading.evaluate((el) => el.closest("[lang]")?.getAttribute("lang"))).toBe("uz");
      await expect(reader.locator("html")).toHaveAttribute("lang", "ru");
      await expect(
        reader.getByRole("heading", { level: 2, name: WEB_T.ru.about.contactTitle }),
      ).toBeVisible();
      // The administrator's list says that Russian is not published.
      await page.goto(`${ADMIN}/content/pages`);
      await expect(main.locator('[data-language="ru"]')).not.toContainText(t.state.published);
      await expect(main.locator('[data-language="uz"]')).toContainText(t.state.published);
    } finally {
      // The newest version goes back into the draft and is published again.
      await page.goto(`${ADMIN}/content/pages/about/ru`);
      await expect(status).toBeVisible();
      await history
        .locator("tbody tr")
        .first()
        .getByRole("button", { name: new RegExp(`^${escaped(start(t.history.restoreName))}`) })
        .click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: t.history.restoreConfirm.action, exact: true })
        .click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await publish();
      await expect(status).toHaveText(new RegExp(`^${escaped(start(t.editor.status.published))}`));
    }
    // Published: readers have the Russian page again at once.
    await reader.goto(`${WEB}/ru/about`);
    await expect(reader.getByRole("heading", { level: 1 })).toHaveText(WEB_T.ru.about.title);
    await expect(reader.getByRole("note")).toHaveCount(0);
    await reader.close();
  });
});

// --- who may use the admin routes --------------------------------------------------------------

for (const who of ["teacher", "moderator"] as const) {
  test(`a ${who} gets 403 from the pages, media and CTF admin routes, and no admin page`, async ({
    browser,
    request,
  }) => {
    test.setTimeout(150_000);
    const { context, page } = await signInStaff(browser, `${who}@kubesec.example`);
    const token = await accessToken(page, request);
    const headers = { host: API.host, authorization: `Bearer ${token}` };
    const api = (path: string) => `${API.url}/api/v1${path}`;
    // The token is good: the same person reads their own profile with it.
    expect((await request.get(api("/me"), { headers })).status()).toBe(200);
    const refused = [
      await request.get(api("/admin/pages"), { headers }),
      await request.get(api("/admin/pages/about/uz"), { headers }),
      await request.put(api("/admin/pages/about/uz/draft"), {
        headers,
        data: { title: "x", description: "", blocks: [] },
      }),
      await request.post(api("/admin/pages/about/uz/publish"), { headers, data: {} }),
      await request.post(api("/admin/media"), {
        headers: { ...headers, "content-type": "image/png" },
        data: png(4),
      }),
      await request.get(api("/admin/ctf/challenges"), { headers }),
      await request.get(api("/admin/ctf/events"), { headers }),
      await request.post(api("/admin/ctf/challenges/import"), { headers, data: { source: "" } }),
    ];
    for (const answer of refused) {
      expect(answer.status(), `${answer.url()}: ${await answer.text()}`).toBe(403);
    }
    // The admin app lets nobody without the administrator's role past its sign-in page.
    for (const path of ["/content/pages", "/content/pages/about/uz", "/ctf/events"]) {
      await page.goto(`${ADMIN}${path}`);
      // The first time the identity server signs them in without a question; after that the
      // app already knows them and answers at once.
      const signIn = page.getByRole("button", { name: "Kirish", exact: true });
      if (!new URL(page.url()).searchParams.has("error")) await signIn.click();
      await page.waitForURL(
        (url) =>
          url.origin === ADMIN &&
          url.pathname === "/signin" &&
          url.searchParams.get("error") === "forbidden",
      );
      await expect(page.getByRole("navigation")).toHaveCount(0);
    }
    await context.close();
  });
}

// --- CTF ---------------------------------------------------------------------------------------

/** The parts of the learner's event and challenge pages, in the page's language. */
function parts(page: Page, locale: Locale) {
  const t = WEB_T[locale].ctfEvent;
  const main = page.getByRole("main");
  return {
    t,
    main,
    join: main.getByRole("button", { name: t.join.submit, exact: true }),
    cards: main.locator("[data-challenge]"),
    card: (id: string) => main.locator(`[data-challenge="${id}"]`),
    board: main.getByRole("table"),
    mine: main.getByRole("row").filter({ hasText: t.board.you }),
    frozen: main.getByTestId("ctf-frozen"),
    live: page.locator("[data-live]"),
    flag: main.getByLabel(new RegExp(`^${escaped(t.flag.label)}`)),
    /** Sends a flag and waits for the server's answer, so tries do not overtake each other. */
    async submit(flag: string) {
      await main.getByLabel(new RegExp(`^${escaped(t.flag.label)}`)).fill(flag);
      await act(page, main.getByRole("button", { name: t.flag.submit, exact: true }));
    },
  };
}

test.describe("CTF", () => {
  test.describe.configure({ mode: "serial" });

  const run = randomUUID().slice(0, 8);
  const FLAGS = { one: `KUBESEC{s20-${run}-bir}`, two: `KUBESEC{s20-${run}-ikki}` };
  const SLUG = { one: `s20-${run}-bir`, two: `s20-${run}-ikki`, box: `s20-${run}-muhit` };
  const EVENT = `s20-${run}`;
  const TEMPLATE = "s20-ctf-muhit";
  const TITLES = {
    challenge: { uz: `S20 topshiriq ${run}`, ru: `S20 задание ${run}`, en: `S20 task ${run}` },
    event: { uz: `S20 musobaqa ${run}`, ru: `S20 соревнование ${run}`, en: `S20 event ${run}` },
    two: `S20 YAML ${run}`,
    box: `S20 muhit ${run}`,
  };
  const ids = { one: "", two: "", box: "", event: "" };
  const learners = {} as Record<
    Locale,
    { context: BrowserContext; page: Page; email: string; name: string }
  >;
  let ownFlag = "";
  const eventUrl = (locale: Locale) => `${WEB}/${locale}/ctf/${EVENT}`;
  const challengeUrl = (locale: Locale, id: string) => `${eventUrl(locale)}/challenges/${id}`;

  test("uz admin: a challenge with three languages, a write-only flag and a file; YAML out and in", async ({
    browser,
  }) => {
    test.setTimeout(240_000);
    const page = await administrator(browser);
    await speak(page, "uz");
    const t = ADMIN_T.uz.ctf;
    const main = page.getByRole("main");
    const button = (name: string) => main.getByRole("button", { name, exact: true });

    await page.goto(`${ADMIN}/ctf/challenges`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.challenges.title);
    await main.getByRole("link", { name: t.challenges.add, exact: true }).click();
    await main.locator('input[name="title"]').fill(TITLES.challenge.uz);
    await main.locator('input[name="slug"]').fill(SLUG.one);
    await main.locator('input[name="points"]').fill("100");
    await button(t.challenge.create).click();
    await page.waitForURL(new RegExp(`/ctf/challenges/${UUID}$`));
    ids.one = new URL(page.url()).pathname.split("/").pop() ?? "";
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLES.challenge.uz);

    // Russian and English are marked as missing until they are written.
    const missing = main.getByTestId("missing-language");
    await expect(missing).toHaveCount(2);
    for (const language of ["ru", "en"] as const) {
      await main.locator(`[data-language="${language}"]`).first().click();
      await main
        .locator(`input[lang="${language}"]:visible`)
        .first()
        .fill(TITLES.challenge[language]);
      await main
        .locator(`textarea[lang="${language}"]:visible`)
        .first()
        .fill(`[MATN] ${language}\n\n- **bir**\n- \`kubectl get pods\``);
      await act(page, button(t.challenge.saveTexts));
      await page.reload();
    }
    await expect(missing).toHaveCount(0);

    // Without a flag it cannot be published; the flag is written and never shown again.
    const flagState = main.getByTestId("flag-state");
    const status = main.getByTestId("challenge-status");
    await expect(flagState).toHaveText(t.flag.unset);
    await act(page, button(t.challenge.moves.published));
    await expect(status).toHaveText(t.statuses.draft);
    const value = field(main, t.flag.value);
    await value.fill(FLAGS.one);
    await act(page, button(t.flag.save));
    await expect(flagState).toHaveText(t.flag.set);
    await expect(value).toHaveValue("");
    await page.reload();
    await expect(flagState).toHaveText(t.flag.set);
    expect(await page.content()).not.toContain(FLAGS.one);

    // A file, through the app's own upload route into the object store.
    await main.locator('input[type="file"]').setInputFiles({
      name: "eslatma.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(`[MATN] ${run}\n`),
    });
    await expect(main.locator('[data-attachment="eslatma.txt"]')).toBeVisible();

    await act(page, button(t.challenge.moves.published));
    await expect(status).toHaveText(t.statuses.published);

    // The export has a keyed hash and never the flag; it comes back as the same challenge.
    await button(t.yaml.export).click();
    const exported = panel(page, "challenge-yaml").locator("textarea");
    await expect(exported).toHaveValue(new RegExp(`slug: ${SLUG.one}`));
    const source = await exported.inputValue();
    expect(source).toContain(ids.one);
    expect(source).toMatch(/hash: "?[0-9a-f]{64}/);
    expect(source).not.toContain(FLAGS.one);
    expect(source).toContain(TITLES.challenge.ru);

    await page.goto(`${ADMIN}/ctf/challenges/import`);
    await main.locator("textarea").fill(source);
    await act(page, button(t.yaml.validate));
    await expect(main).toContainText(t.yaml.valid);
    await button(t.yaml.import).click();
    await page.waitForURL(`${ADMIN}/ctf/challenges/${ids.one}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLES.challenge.uz);
    await expect(flagState).toHaveText(t.flag.set);
    await expect(missing).toHaveCount(0);
    await expect(main.locator('[data-attachment="eslatma.txt"]')).toBeVisible();
    // An import may bring a challenge back as it was written: published again if it is a draft.
    if ((await status.innerText()) !== t.statuses.published) {
      await act(page, button(t.challenge.moves.published));
    }
    await expect(status).toHaveText(t.statuses.published);

    // A second challenge arrives as YAML with its flag, which is hashed at once.
    await page.goto(`${ADMIN}/ctf/challenges/import`);
    await main
      .locator("textarea")
      .fill(
        [
          `slug: ${SLUG.two}`,
          "kind: static",
          "category: misc",
          "difficulty: easy",
          `title: "${TITLES.two}"`,
          "scoring: static",
          "points: 150",
          "flag:",
          "  kind: static",
          `  value: "${FLAGS.two}"`,
          "",
        ].join("\n"),
      );
    await act(page, button(t.yaml.validate));
    await expect(main).toContainText(t.yaml.valid);
    await button(t.yaml.import).click();
    await page.waitForURL(new RegExp(`/ctf/challenges/${UUID}$`));
    ids.two = new URL(page.url()).pathname.split("/").pop() ?? "";
    expect(ids.two).not.toBe(ids.one);
    await expect(flagState).toHaveText(t.flag.set);
    expect(await page.content()).not.toContain(FLAGS.two);
    await act(page, button(t.challenge.moves.published));
    await expect(status).toHaveText(t.statuses.published);
  });

  test("uz admin: an instance challenge on a lab template that declares the seed “flag”", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const page = await administrator(browser);
    await speak(page, "uz");
    const t = ADMIN_T.uz.ctf;
    const lab = ADMIN_T.uz.labTemplate;
    const main = page.getByRole("main");
    const button = (name: string) => main.getByRole("button", { name, exact: true });

    // The template, made once per stack and published as an administrator does.
    const opened = await page.goto(`${ADMIN}/labs/templates/${TEMPLATE}`);
    if (opened?.status() === 404) {
      await page.goto(`${ADMIN}/labs/templates/new`);
      await main
        .locator("textarea")
        .fill(
          [
            `id: ${TEMPLATE}`,
            "version: 1",
            'title: "S20 CTF muhiti"',
            'description: "[MATN]"',
            "kind: linux",
            "category: Linux",
            'resources: { cpu: "1", memory: "1Gi", ttl_minutes: 45, extend_minutes: 15, max_extends: 2 }',
            "seed:",
            '  flag: "{rand:8}"',
            "setup:",
            '  - write_file: { path: /root/flag.txt, content: "{flag}" }',
            "tasks:",
            "  - id: t1",
            '    text: "[MATN]"',
            "    checks: [c1]",
            "checks:",
            '  - { id: c1, type: answer, prompt: "Bayroq", expect: "{flag}", points: 100 }',
            "pass_points: 100",
            "",
          ].join("\n"),
        );
      await button(lab.create).click();
      await page.waitForURL(`${ADMIN}/labs/templates/${TEMPLATE}`);
    }
    const state = page.getByText(/^(Qoralama|Sinovda|Nashr qilingan|Oʻchirilgan): /).first();
    await expect(state).toBeVisible();
    if (!(await state.textContent())?.startsWith("Nashr qilingan")) {
      await button(lab.moves.published).click();
      await page.getByRole("button", { name: lab.publishConfirm, exact: true }).click();
      await expect(page.getByText(/^Nashr qilingan: /).first()).toBeVisible();
    }

    await page.goto(`${ADMIN}/ctf/challenges/new`);
    await main.locator('input[name="title"]').fill(TITLES.box);
    await main.locator('input[name="slug"]').fill(SLUG.box);
    await main.locator('[name="kind"]').selectOption("instance");
    await main.locator('[name="templateId"]').selectOption(TEMPLATE);
    await main.locator('input[name="points"]').fill("300");
    await button(t.challenge.create).click();
    await page.waitForURL(new RegExp(`/ctf/challenges/${UUID}$`));
    ids.box = new URL(page.url()).pathname.split("/").pop() ?? "";

    // One flag per learner: nothing is typed, the server derives it.
    const flagForm = main.locator("form", { has: page.getByTestId("flag-state") });
    await flagForm.locator('[name="kind"]').selectOption("dynamic");
    await expect(flagForm.locator('[name="value"]')).toHaveCount(0);
    await act(page, button(t.flag.save));
    await page.reload();
    await expect(main.getByTestId("flag-state")).toHaveText(t.flag.set);
    await expect(flagForm).toContainText(t.flag.kindNow.dynamic);
    await act(page, button(t.challenge.moves.published));
    await expect(main.getByTestId("challenge-status")).toHaveText(t.statuses.published);
  });

  test("ru admin: an event that started an hour ago is published and runs", async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await administrator(browser);
    await speak(page, "ru");
    const t = ADMIN_T.ru.ctf;
    const main = page.getByRole("main");
    const button = (name: string) => main.getByRole("button", { name, exact: true });

    await page.goto(`${ADMIN}/ctf/events`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.events.title);
    await page.goto(`${ADMIN}/ctf/events/new`);
    const endsAt = tashkent(24 * 60);
    await main.locator('input[name="title"]').fill(TITLES.event.uz);
    await main.locator('input[name="titleRu"]').fill(TITLES.event.ru);
    await main.locator('input[name="titleEn"]').fill(TITLES.event.en);
    await main.locator('input[name="slug"]').fill(EVENT);
    // core-api takes a start in the past: the event runs from the moment it is published.
    await main.locator('input[name="startsAt"]').fill(tashkent(-60));
    await main.locator('input[name="endsAt"]').fill(endsAt);
    await expect(main).toContainText(t.event.zone);
    await button(t.event.create).click();
    await page.waitForURL(new RegExp(`/ctf/events/${UUID}$`));
    ids.event = new URL(page.url()).pathname.split("/").pop() ?? "";
    await expect(main.locator('input[name="endsAt"]')).toHaveValue(endsAt);

    const state = main.getByTestId("event-state");
    await expect(state).toHaveText(t.states.draft);
    for (const id of [ids.one, ids.two, ids.box]) {
      await field(main, t.event.addChallenge).selectOption(id);
      await button(t.event.add).click();
    }
    for (const slug of Object.values(SLUG)) {
      await expect(main.locator(`[data-challenge="${slug}"]`)).toBeVisible();
    }
    await act(page, button(t.event.saveChallenges));
    await act(page, button(t.event.publish));
    await expect(state).toHaveText(t.states.running);
  });

  test("learners in uz, ru and en join; a wrong flag is one neutral sentence; the sixth try waits", async ({
    browser,
    request,
  }) => {
    test.setTimeout(300_000);
    for (const locale of LOCALES) {
      const name = `S20${locale}${run.slice(0, 4)}`;
      const person = await register(browser, name, recorded(`learner-${locale}`));
      listen(person.context);
      learners[locale] = { ...person, name: `${name} Sinov` };
      const { page, email } = person;
      const { t, main, join, cards, card, mine, live, flag, submit } = parts(page, locale);

      // Before the address is confirmed nobody joins.
      await page.goto(eventUrl(locale));
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLES.event[locale]);
      await expect(page.locator("#ctf-event-title + *")).toHaveText(t.states.running);
      await expect(cards).toHaveCount(0);
      await expect(main).toContainText(t.joinToSee);
      await join.click();
      await expect(join).toBeVisible();
      await expect(cards).toHaveCount(0);

      await confirmEmail(page, request, email);
      await page.goto(`${WEB}/${locale}/ctf/competitions`);
      await main.getByRole("link", { name: TITLES.event[locale] }).first().click();
      await expect(page).toHaveURL(eventUrl(locale));
      await join.click();
      await expect(cards).toHaveCount(3);
      await expect(join).toHaveCount(0);
      await expect(mine.getByRole("cell").last()).toHaveText("0");
      await expect(live).toHaveAttribute("data-live", "live");

      // The challenge in the page's language, with its file as a download.
      await card(ids.one).click();
      await expect(page).toHaveURL(challengeUrl(locale, ids.one));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLES.challenge[locale]);
      if (locale !== "uz") await expect(main.locator("code")).toHaveText("kubectl get pods");
      const file = main.getByRole("link", { name: "eslatma.txt", exact: true });
      const download = await page.request.get((await file.getAttribute("href")) ?? "");
      expect(download.status()).toBe(200);
      expect(download.headers()["content-disposition"]).toMatch(/^attachment/);
      expect(await download.text()).toBe(`[MATN] ${run}\n`);

      // A near miss and anything else get the same answer.
      for (const wrong of [FLAGS.one.replace("bir", "bis"), "KUBESEC{far-away}"]) {
        await submit(wrong);
        await expect(main.getByText(t.flag.wrong, { exact: true })).toBeVisible();
        await expect(flag).toHaveValue("");
        expect(await page.content()).not.toContain(wrong);
      }

      // Five tries a minute on one challenge; the sixth is told how long to wait.
      await page.goto(challengeUrl(locale, ids.two));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLES.two);
      for (let n = 0; n < 5; n += 1) {
        await submit(`KUBESEC{try-${n}}`);
        await expect(main.getByText(t.flag.wrong, { exact: true })).toBeVisible();
      }
      await submit("KUBESEC{try-6}");
      const [before, after = ""] = t.flag.rateLimited.split(/\{n,.*\}\}/);
      const wait = main.getByText(start(before ?? ""));
      await expect(wait).toBeVisible();
      await expect(wait).toContainText(/\d+/);
      if (after) await expect(wait).toContainText(after);
      await expect(main.getByText(t.flag.wrong, { exact: true })).toHaveCount(0);
      await expect(main.getByRole("button", { name: t.flag.submit, exact: true })).toBeDisabled();
    }
  });

  test("a solve reaches another learner's scoreboard without a reload, with first blood", async () => {
    test.setTimeout(120_000);
    const solver = learners.uz;
    const watcher = learners.en;
    const watching = parts(watcher.page, "en");
    await watcher.page.goto(eventUrl("en"));
    await expect(watching.live).toHaveAttribute("data-live", "live");
    await expect(watching.board.getByRole("row")).toHaveCount(4);
    await expect(watching.main.getByRole("row").filter({ hasText: /100/ })).toHaveCount(0);
    await watcher.page.evaluate(() => Object.assign(window, { stayed: true }));

    const { t, main, submit, flag, card, mine } = parts(solver.page, "uz");
    await solver.page.goto(challengeUrl("uz", ids.one));
    await submit(FLAGS.one);
    const said = main.getByRole("status").filter({ hasText: "+100" });
    await expect(said).toContainText(start(t.flag.correctPoints));
    await expect(said).toContainText(t.flag.firstBlood);
    await expect(flag).toHaveCount(0);
    expect(await solver.page.content()).not.toContain(FLAGS.one);

    // The other learner's page: the solver is first, with the first solve marked. Profiles are
    // private until their owners open them, so the row has no name.
    const first = watching.board.getByRole("row").nth(1);
    await expect(first.getByRole("cell").last()).toHaveText("100");
    await expect(first).toContainText(fill(watching.t.board.solvesFirst, { n: 1, first: 1 }));
    await expect(first).not.toContainText(solver.name);
    expect(await watcher.page.evaluate(() => "stayed" in window)).toBe(true);

    await solver.page.goto(eventUrl("uz"));
    await expect(card(ids.one)).toHaveAttribute("data-solved", "true");
    await expect(mine.getByRole("cell").last()).toHaveText("100");
  });

  test("the worker credits KUBE for the solve and awards the first-flag badge", async () => {
    test.skip(!PSQL, "needs KUBESEC_STACK_PSQL");
    const of = `(SELECT id FROM accounts.profiles WHERE email = '${learners.uz.email}')`;
    await expect
      .poll(
        () =>
          sql(
            `SELECT amount FROM gamification.points_ledger WHERE user_id = ${of} ` +
              "AND reason = 'ctf.solved';",
          ).map((row) => row[0]),
        { timeout: 30_000 },
      )
      .toEqual(["100"]);
    await expect
      .poll(
        () =>
          sql(
            `SELECT code FROM gamification.user_achievements WHERE user_id = ${of} ` +
              "AND code = 'first-flag';",
          ).length,
        { timeout: 30_000 },
      )
      .toBe(1);
    // The profile shows what the ledger has.
    await learners.uz.page.goto(`${WEB}/uz/profile`);
    await expect(learners.uz.page.getByRole("main")).toContainText("100");
  });

  test("an instance challenge: the session is ready, another learner's flag is wrong and recorded, one's own solves", async () => {
    test.skip(!PSQL, "needs KUBESEC_STACK_PSQL: a learner's flag is only inside their environment");
    test.setTimeout(240_000);
    const owner = learners.uz;
    const { t, main, submit } = parts(owner.page, "uz");
    await owner.page.goto(challengeUrl("uz", ids.box));
    await expect(owner.page.getByRole("heading", { level: 1 })).toHaveText(TITLES.box);
    await main.getByRole("button", { name: t.instance.start, exact: true }).click();
    await owner.page.waitForURL(/\/uz\/play\/sessions\/[^/?]+\?event=/);
    const session = new URL(owner.page.url()).pathname.split("/").pop() ?? "";
    await expect(terminalRows(owner.page)).toContainText("student@lab:~$", { timeout: 90_000 });
    expect(sql(`SELECT state, purpose FROM labs.sessions WHERE id = '${session}';`)).toEqual([
      ["ready", "ctf"],
    ]);
    const back = owner.page.getByRole("link", { name: t.instance.back }).first();
    await expect(back).toHaveAttribute(
      "href",
      new RegExp(`/uz/ctf/${EVENT}/challenges/${ids.box}`),
    );

    // The flag is the session's seed, and only its keyed hash is with the CTF tables.
    ownFlag =
      sql(
        `SELECT seed ->> 'flag' FROM labs.session_seeds WHERE session_id = '${session}';`,
      )[0]?.[0] ?? "";
    expect(ownFlag).toMatch(/^KUBESEC\{[0-9a-f]{32}\}$/);

    // Another participant types it: a wrong flag like any other, and an incident.
    const other = learners.ru;
    const theirs = parts(other.page, "ru");
    await other.page.goto(challengeUrl("ru", ids.box));
    await theirs.submit(ownFlag);
    await expect(theirs.main.getByText(theirs.t.flag.wrong, { exact: true })).toBeVisible();
    expect(
      sql(
        "SELECT i.kind, u.email, o.email FROM ctf.incidents i " +
          "JOIN accounts.profiles u ON u.id = i.user_id " +
          "JOIN accounts.profiles o ON o.id = i.other_user_id " +
          `WHERE i.event_id = '${ids.event}';`,
      ),
    ).toEqual([["shared_flag", other.email, owner.email]]);

    // Its owner solves with it; the challenge then offers the live session instead of a new one.
    await owner.page.goto(challengeUrl("uz", ids.box));
    await expect(main.getByRole("link", { name: t.instance.open, exact: true })).toBeVisible();
    await submit(ownFlag);
    const said = main.getByRole("status").filter({ hasText: "+300" });
    await expect(said).toContainText(t.flag.firstBlood);
  });

  test("en admin: the freeze hides later solves from learners, not from the administrator", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const page = await administrator(browser);
    await speak(page, "en");
    const t = ADMIN_T.en.ctf;
    const main = page.getByRole("main");

    const watcher = learners.en;
    const watching = parts(watcher.page, "en");
    await watcher.page.goto(eventUrl("en"));
    await expect(watching.live).toHaveAttribute("data-live", "live");
    await expect(watching.frozen).toHaveCount(0);
    await watcher.page.evaluate(() => Object.assign(window, { stayed: true }));

    // The freeze is the current minute, which has begun: the board stands still from now.
    await page.goto(`${ADMIN}/ctf/events/${ids.event}`);
    await main.locator('input[name="freezeAt"]').fill(tashkent(0));
    await act(page, main.getByRole("button", { name: t.event.save, exact: true }));
    await expect(main.getByTestId("event-state")).toHaveText(t.states.frozen);

    // The learner's page learns it from the stream.
    await expect(watching.frozen).toBeVisible({ timeout: 20_000 });
    await expect(watching.frozen).toContainText(start(watching.t.board.frozenAt));
    await expect(watcher.page.locator("#ctf-event-title + *")).toHaveText(watching.t.states.frozen);
    expect(await watcher.page.evaluate(() => "stayed" in window)).toBe(true);
    const stood = await watching.board.innerText();

    // Flags are still taken: the Russian-speaking learner solves the first challenge.
    const late = learners.ru;
    const theirs = parts(late.page, "ru");
    await late.page.goto(challengeUrl("ru", ids.one));
    await theirs.submit(FLAGS.one);
    const said = theirs.main.getByRole("status").filter({ hasText: "+100" });
    await expect(said).toContainText(start(theirs.t.flag.correctPoints));
    await expect(said).not.toContainText(theirs.t.flag.firstBlood);

    // Solved for them, and not on any learner's board.
    await late.page.goto(eventUrl("ru"));
    await expect(theirs.card(ids.one)).toHaveAttribute("data-solved", "true");
    await expect(theirs.frozen).toBeVisible();
    await expect(theirs.mine.getByRole("cell").last()).toHaveText("0");
    await watcher.page.reload();
    await expect(watching.frozen).toBeVisible();
    expect(await watching.board.innerText()).toBe(stood);

    // The administrator's board is never frozen.
    await page.goto(`${ADMIN}/ctf/events/${ids.event}/monitor`);
    await expect(main.getByTestId("event-state")).toHaveText(t.states.frozen);
    const board = panel(page, "monitor-board");
    await expect(
      board.getByRole("row").filter({ hasText: late.name }).getByRole("cell", { name: "100" }),
    ).toHaveCount(1);
  });

  test("en admin: the monitor counts solves and wrong tries, hides a challenge, disqualifies and reinstates", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const page = await administrator(browser);
    await speak(page, "en");
    const t = ADMIN_T.en.ctf.monitor;
    const main = page.getByRole("main");
    const named = (message: string, name: string) =>
      main.getByRole("button", { name: fill(message, { name }), exact: true });
    await page.goto(`${ADMIN}/ctf/events/${ids.event}/monitor`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);

    // Three learners; per challenge the solves, the wrong tries and their share.
    const numbers = main.getByRole("list", { name: t.numbers, exact: true });
    await expect(numbers.getByRole("listitem").first()).toContainText("3");
    const challenges = panel(page, "monitor-challenges");
    const cells = (title: string) =>
      challenges.getByRole("row").filter({ hasText: title }).getByRole("cell");
    // Each learner tried two wrong flags on the first challenge; two of them solved it.
    await expect(cells(TITLES.challenge.uz).nth(1)).toHaveText("2");
    await expect(cells(TITLES.challenge.uz).nth(2)).toHaveText("6");
    await expect(cells(TITLES.challenge.uz).nth(3)).toHaveText(/^75\s?%$/);
    // Five counted tries each on the second; the sixth was not evaluated and is not logged.
    await expect(cells(TITLES.two).nth(1)).toHaveText("0");
    await expect(cells(TITLES.two).nth(2)).toHaveText("15");
    await expect(cells(TITLES.two).nth(3)).toHaveText(/^100\s?%$/);

    const recent = panel(page, "monitor-recent");
    await expect(recent).toContainText(t.correct);
    await expect(recent).toContainText(learners.uz.name);
    if (PSQL) {
      await expect(numbers.getByRole("listitem").nth(1)).toContainText("1");
      await expect(numbers.getByRole("listitem").nth(2)).toContainText("1");
      const incident = panel(page, "monitor-incidents").locator('[data-incident="shared_flag"]');
      await expect(incident).toContainText(t.incidentKinds.shared_flag);
      await expect(incident).toContainText(learners.ru.name);
      await expect(incident).toContainText(learners.uz.name);
    }
    // The page has neither a flag nor what was typed.
    const html = await page.content();
    for (const secret of [FLAGS.one, FLAGS.two, "KUBESEC{far-away}", "KUBESEC{try-"]) {
      expect(html).not.toContain(secret);
    }

    // Hiding takes the challenge off the learners' page, showing brings it back.
    const watcher = learners.en;
    const watching = parts(watcher.page, "en");
    await watcher.page.goto(eventUrl("en"));
    await expect(watching.cards).toHaveCount(3);
    await act(page, named(t.hideName, TITLES.two));
    await expect(named(t.showName, TITLES.two)).toBeVisible();
    await expect(cells(TITLES.two).first()).toContainText(t.hidden);
    await watcher.page.reload();
    await expect(watching.cards).toHaveCount(2);
    await expect(watching.card(ids.two)).toHaveCount(0);
    await act(page, named(t.showName, TITLES.two));
    await expect(named(t.hideName, TITLES.two)).toBeVisible();
    await watcher.page.reload();
    await expect(watching.cards).toHaveCount(3);

    // Disqualified with a reason: no flags for them; reinstated, the form is back.
    const out = learners.ru;
    const theirs = parts(out.page, "ru");
    await named(t.disqualifyName, out.name).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[name="answer"]').fill(`[MATN] sabab ${run}`);
    await act(page, dialog.getByRole("button", { name: t.disqualify, exact: true }));
    await expect(dialog).toHaveCount(0);
    const board = panel(page, "monitor-board");
    const row = board.getByRole("row").filter({ hasText: out.name });
    await expect(row).toContainText(t.disqualified);
    await expect(row).toContainText(`[MATN] sabab ${run}`);
    await expect(row.getByRole("cell").first()).toHaveText("—");
    await out.page.goto(eventUrl("ru"));
    await expect(theirs.main).toContainText(theirs.t.disqualified);
    await out.page.goto(challengeUrl("ru", ids.two));
    await expect(theirs.flag).toHaveCount(0);
    await act(page, named(t.reinstateName, out.name));
    await expect(board).not.toContainText(`[MATN] sabab ${run}`);
    await out.page.goto(challengeUrl("ru", ids.two));
    await expect(theirs.flag).toBeVisible();
  });

  test("the audit log has every write; no flag is stored or sent in plain, nor its hash sent", async ({
    browser,
  }) => {
    test.skip(!PSQL, "needs KUBESEC_STACK_PSQL");
    test.setTimeout(120_000);
    const mine = `'${ids.one}', '${ids.two}', '${ids.box}'`;

    // Every write of this run is in the audit log, and no row of it has a flag.
    const audit = sql(
      "SELECT action, target, details::text FROM admin.audit_log " +
        "WHERE at > now() - interval '2 hours' ORDER BY id;",
    );
    const about = (id: string) => audit.filter((row) => row.slice(1).join("|").includes(id));
    const actions = (rows: string[][]) => [...new Set(rows.map((row) => row[0]))].sort();
    expect(actions(about(ids.one))).toEqual(
      expect.arrayContaining([
        "ctf.attachment_add",
        "ctf.challenge_create",
        "ctf.challenge_import",
        "ctf.challenge_status",
        "ctf.challenge_update",
      ]),
    );
    expect(actions(about(ids.event))).toEqual(
      expect.arrayContaining([
        "ctf.challenge_hide",
        "ctf.disqualify",
        "ctf.event_create",
        "ctf.event_publish",
        "ctf.event_update",
        "ctf.reinstate",
      ]),
    );
    expect(actions(audit)).toEqual(
      expect.arrayContaining(["media.upload", "page.draft_save", "page.publish", "page.restore"]),
    );
    const secrets = [FLAGS.one, FLAGS.two, ownFlag].filter(Boolean);
    for (const row of audit) {
      for (const secret of secrets) expect(row.join("|")).not.toContain(secret);
    }

    // The CTF tables: keyed hashes only, of the flags and of every try.
    const stored = sql(
      `SELECT c::text FROM ctf.challenges c WHERE id IN (${mine}) ` +
        `UNION ALL SELECT s::text FROM ctf.submissions s WHERE event_id = '${ids.event}' ` +
        `UNION ALL SELECT d::text FROM ctf.dynamic_flags d WHERE challenge_id IN (${mine});`,
    ).map((row) => row.join("|"));
    expect(stored.length).toBeGreaterThan(20);
    for (const row of stored) {
      expect(row).not.toMatch(/KUBESEC\{/i);
      for (const secret of secrets) expect(row).not.toContain(secret);
    }
    const hashes = sql(
      `SELECT flag_hash FROM ctf.challenges WHERE id IN (${mine}) AND flag_hash IS NOT NULL ` +
        `UNION SELECT submitted_hash FROM ctf.submissions WHERE event_id = '${ids.event}' ` +
        `UNION SELECT flag_hash FROM ctf.dynamic_flags WHERE challenge_id IN (${mine});`,
    ).map((row) => row[0] ?? "");
    expect(hashes.length).toBeGreaterThan(3);
    for (const hash of hashes) expect(hash).toMatch(/^[0-9a-f]{64}$/);

    // The administrator speaks Uzbek again, as the other stack tests expect.
    await speak(await administrator(browser), "uz");

    // Everything the browsers received in this file. The one answer with a keyed hash is the
    // administrator's YAML export (backend D-232), and the import that brought it back.
    await staff?.context.close();
    staff = undefined;
    for (const person of Object.values(learners)) await person.context.close();
    const leaks: string[] = [];
    let answers = 0;
    for (const path of hars) {
      const har = JSON.parse(readFileSync(path, "utf8")) as {
        log: {
          entries: {
            request: { method: string; url: string };
            response: {
              headers: { name: string; value: string }[];
              content: { text?: string; encoding?: string };
            };
          }[];
        };
      };
      for (const { request, response } of har.log.entries) {
        answers += 1;
        const { text = "", encoding } = response.content;
        const body = encoding === "base64" ? Buffer.from(text, "base64").toString("utf8") : text;
        const all = body + JSON.stringify(response.headers);
        const where = `${path.split("/").pop()}: ${request.method} ${request.url}`;
        for (const secret of secrets) {
          if (all.includes(secret)) leaks.push(`a flag in ${where}`);
        }
        const exported = path.endsWith("admin.har") && body.includes(`slug: ${SLUG.one}`);
        for (const hash of hashes) {
          if (all.includes(hash) && !exported) leaks.push(`a hash in ${where}`);
        }
      }
    }
    expect(answers).toBeGreaterThan(200);
    expect(leaks).toEqual([]);
    for (const line of consoles) {
      for (const secret of [...secrets, ...hashes]) expect(line).not.toContain(secret);
    }
  });

  test.afterAll(async () => {
    // After a failure the administrator may still speak another language.
    if (staff) await speak(staff.page, "uz").catch(() => undefined);
  });
});

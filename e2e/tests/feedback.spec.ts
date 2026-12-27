import { randomUUID } from "node:crypto";
import { locales } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { FEEDBACK, FEEDBACK_WORDS, MARKUP_TEXT } from "../api/feedback.ts";
import { LESSON } from "../api/live.ts";
import { sampleImage } from "../api/reading.ts";
import routes from "../routes.json" with { type: "json" };
import { ADMIN_URL, API_URL } from "./env.ts";
import {
  click,
  expectAccessible,
  fakeChat,
  fakeTerminal,
  localized,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * The feedback button (step 22): the dialog signed in and signed out, with and without a
 * screenshot; the screens it stays away from; and its messages in the admin app.
 */
const WEB = { uz: webUz, ru: webRu, en: webEn };
const uz = webUz.feedback;
const admin = adminUz.feedback;
const PHONE = { width: 390, height: 844 };
const PNG = { name: "ekran.png", mimeType: "image/png", buffer: sampleImage.bytes };

const button = (page: Page, name = uz.open) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");

async function open(page: Page, name = uz.open) {
  await click(page, button(page, name));
  await expect(dialog(page)).toBeVisible();
}

/** What core-api got with this text. */
async function received(page: Page, text: string) {
  const answer = await page.request.get(`${API_URL}/e2e/feedback?text=${encodeURIComponent(text)}`);
  return ((await answer.json()) as { received: unknown }).received;
}

for (const locale of locales) {
  test(`signed out, ${locale}: the text and the page's path are sent`, async ({ page }) => {
    const errors = watchErrors(page);
    const t = WEB[locale].feedback;
    const text = `[FIKR ${randomUUID()}]`;
    await page.goto(`${localized("/courses", locale)}?plan=free&token=maxfiy#qism`);
    await open(page, t.open);
    await expect(page.getByTestId("feedback-page")).toHaveText(`/${locale}/courses`);
    await dialog(page).getByLabel(t.text).fill(text);
    await click(page, dialog(page).getByRole("button", { name: t.send }));
    await expect(page.getByText(t.sent, { exact: true })).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    expect(await received(page, text)).toEqual({
      user: null,
      page: `/${locale}/courses`,
      screenshot: null,
    });
    errors.expectNone();
  });
}

test("signed in, with a screenshot that was chosen, taken away and chosen again", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const text = `[FIKR ${randomUUID()}]\nikkinchi qator`;
  const user = await signIn(page, { to: "/profile" });
  await open(page);
  const file = page.getByTestId("feedback-screenshot");
  await file.setInputFiles(PNG);
  await expect(dialog(page)).toContainText("ekran.png");
  await click(page, dialog(page).getByRole("button", { name: uz.screenshotRemove }));
  await expect(dialog(page)).not.toContainText("ekran.png");
  await file.setInputFiles(PNG);
  await dialog(page).getByLabel(uz.text).fill(text);
  await click(page, dialog(page).getByRole("button", { name: uz.send }));
  await expect(page.getByText(uz.sent, { exact: true })).toBeVisible();
  const got = await received(page, text);
  expect(got).toMatchObject({
    page: "/uz/profile",
    screenshot: { type: "image/png", bytes: sampleImage.bytes.length },
  });
  expect((got as { user: string }).user).toBe(user);
  errors.expectNone();
});

test("a wrong file, a file that is too large and an empty text are said before sending", async ({
  page,
}) => {
  await page.goto("/uz/pricing");
  await open(page);
  const file = page.getByTestId("feedback-screenshot");
  await file.setInputFiles({ name: "a.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<") });
  await expect(dialog(page).getByRole("alert")).toHaveText(uz.wrongType);
  await file.setInputFiles({ ...PNG, buffer: Buffer.alloc(2 * 1024 * 1024 + 1) });
  await expect(dialog(page).getByRole("alert")).toHaveText(uz.tooLarge);
  await file.setInputFiles(PNG);
  await expect(dialog(page).getByRole("alert")).toHaveCount(0);
  await click(page, dialog(page).getByRole("button", { name: uz.send }));
  await expect(dialog(page).getByRole("alert")).toHaveText(uz.textMissing);
});

test("a refusal keeps the text: a file of another type, the limit, no storage, no network", async ({
  page,
}) => {
  await page.goto("/uz/articles");
  await open(page);
  const text = dialog(page).getByLabel(uz.text);
  const send = dialog(page).getByRole("button", { name: uz.send });
  const alert = dialog(page).getByRole("alert");
  // Named PNG, but not one: only the server reads the file.
  await page.getByTestId("feedback-screenshot").setInputFiles({ ...PNG, buffer: Buffer.from("x") });
  await text.fill("salom");
  await click(page, send);
  await expect(alert).toHaveText("[FAYL TURI MOS EMAS]");
  await click(page, dialog(page).getByRole("button", { name: uz.screenshotRemove }));
  await text.fill(FEEDBACK_WORDS.storageOff);
  await click(page, send);
  await expect(alert).toHaveText("[RASMSIZ YUBORING]");
  await text.fill(FEEDBACK_WORDS.tooMany);
  await click(page, send);
  await expect(alert).toHaveText(webUz.errors.rateLimited);
  await page.context().setOffline(true);
  await click(page, send);
  await expect(alert).toHaveText(webUz.errors.unavailable);
  await expect(text).toHaveValue(FEEDBACK_WORDS.tooMany);
});

test("by keyboard: opens, keeps the focus, closes and gives it back", async ({ page }) => {
  await page.goto("/uz/pricing");
  await expect
    .poll(() => button(page).evaluate((el) => Object.keys(el).some((k) => k.startsWith("__react"))))
    .toBe(true);
  await button(page).focus();
  await page.keyboard.press("Enter");
  const inside = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  await expect.poll(inside).toBe(true);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    expect(await inside(), `tab ${i}`).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page)).toBeFocused();
});

for (const { width, height } of [PHONE, { width: 1440, height: 900 }]) {
  test(`the dialog fits and is accessible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/uz/courses");
    await open(page);
    const box = await dialog(page).boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    await expect(dialog(page).getByRole("button", { name: uz.send })).toBeInViewport();
    await expectAccessible(page, width);
  });
}

test("no button where people work to the edges of the screen", async ({ page }) => {
  test.setTimeout(90_000);
  await fakeTerminal(page);
  await fakeChat(page, { state: "scheduled" });
  await signIn(page, { to: "/learn" });
  await expect(button(page)).toBeVisible();
  for (const path of [
    "/learn/pod-security-standards/lab/pss-fix-privileged",
    "/learn/pod-security-standards/exam",
    `/live/${LESSON.mineYoutube}`,
    ...routes.web.map((route) => route.path).filter((path) => /^\/(visual|learn\/.+\/)/.test(path)),
  ]) {
    if (path.includes("/exam/result")) continue;
    await page.goto(localized(path));
    await expect(page.locator("body"), path).not.toBeEmpty();
    await expect(button(page), path).toHaveCount(0);
  }
});

/** The controls that the button lies on although the page is scrolled to its end. */
const covered = (page: Page, name: string) =>
  page.evaluate((label) => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const own = document.querySelector(`button[aria-label="${label}"]`)!;
    const at = own.getBoundingClientRect();
    return [...document.querySelectorAll("a[href], button, input, select, textarea, iframe")]
      .filter((el) => {
        if (el === own || el.closest("[aria-hidden=true], [inert]")) return false;
        const box = el.getBoundingClientRect();
        return (
          box.width > 1 &&
          box.height > 1 &&
          getComputedStyle(el).visibility !== "hidden" &&
          box.left < at.right &&
          box.right > at.left &&
          box.top < at.bottom &&
          box.bottom > at.top
        );
      })
      .map((el) => el.outerHTML.slice(0, 120));
  }, name);

for (const [device, size] of [
  ["phone", PHONE],
  ["desktop", { width: 1440, height: 900 }],
] as const) {
  test(`${device}: at the end of a page the button lies on no control`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(size);
    const found: string[] = [];
    let checked = 0;
    const visit = async (paths: string[]) => {
      for (const path of paths) {
        await page.goto(localized(path));
        if (!(await button(page).count())) continue;
        checked++;
        for (const html of await covered(page, uz.open)) found.push(`${path}: ${html}`);
      }
    };
    await visit(routes.web.filter((route) => !("session" in route)).map((route) => route.path));
    await signIn(page);
    await visit(
      routes.web
        .filter((route) => "session" in route && !("role" in route))
        .map((route) => route.path),
    );
    expect(found).toEqual([]);
    expect(checked).toBeGreaterThan(20);
  });
}

test.describe("admin", () => {
  test.use({ baseURL: ADMIN_URL });

  test("the list is filtered by status, sender and words", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { app: "admin", to: "/feedback" });
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows).toHaveCount(5);
    const filter = (label: string, name: string) =>
      click(
        page,
        page.getByRole("navigation", { name: label }).getByRole("link", { name, exact: true }),
      );
    await filter(admin.filters, admin.status.open);
    await expect(rows).toHaveCount(4);
    await filter(admin.senders, admin.sender.visitor);
    await expect(rows).toHaveCount(3);
    await expect(page).toHaveURL(/status=open&sender=visitor$/);
    await page.getByRole("searchbox").fill("/join");
    await page.getByRole("searchbox").press("Enter");
    await expect(rows).toHaveCount(2);
    await expect(page).toHaveURL(/status=open/);
    await expect(rows.nth(1)).toContainText("/ru/join/…");
    errors.expectNone();
  });

  test("a text is text; the screenshot is private; done, reopened, deleted", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { app: "admin", to: "/feedback" });
    // In the list and on the page: the markup is read, not made.
    const entry = page.getByRole("link", { name: "<b>qalin</b>" });
    await expect(entry).toBeVisible();
    await click(page, entry);
    await page.waitForURL(`**/feedback/${FEEDBACK.markup}`);
    const text = page.getByTestId("feedback-text");
    expect(await text.evaluate((el) => el.textContent)).toBe(MARKUP_TEXT);
    expect(await text.evaluate((el) => el.childElementCount)).toBe(0);
    await expect(page).toHaveTitle(new RegExp(admin.one));

    const image = page.getByRole("img", { name: admin.screenshotAlt });
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBe(640);
    const address = `/api/feedback/${FEEDBACK.markup}/screenshot`;
    const loaded = await page.request.get(address);
    expect(loaded.headers()).toMatchObject({
      "content-type": "image/png",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    });

    await click(page, page.getByRole("button", { name: admin.markDone }));
    await expect(page.getByText(admin.status.done, { exact: true })).toBeVisible();
    await click(page, page.getByRole("button", { name: admin.reopen }));
    await expect(page.getByText(admin.status.open, { exact: true })).toBeVisible();

    await click(page, page.getByRole("button", { name: admin.delete, exact: true }));
    await expect(dialog(page)).toContainText(admin.deleteText);
    await click(page, dialog(page).getByRole("button", { name: admin.delete }));
    await page.waitForURL("**/feedback");
    await expect(page.getByRole("table").getByRole("row")).toHaveCount(4);
    expect((await page.request.get(address)).status()).toBe(404);
    errors.expectNone();
  });

  test("an image that was not saved is said, and a code in an address is no link", async ({
    page,
  }) => {
    await signIn(page, { app: "admin", to: `/feedback/${FEEDBACK.lost}` });
    await expect(page.getByText(admin.screenshotMissing)).toBeVisible();
    await expect(page.getByText("/uz/courses", { exact: true })).toBeVisible();
    await page.goto(`/feedback/${FEEDBACK.visitor}`);
    await expect(page.getByText("/ru/join/…")).toBeVisible();
    await expect(page.getByRole("link", { name: "/ru/join" })).toHaveCount(0);
  });

  test("a screenshot is refused without a session", async ({ request }) => {
    const answer = await request.get(`/api/feedback/${FEEDBACK.markup}/screenshot`);
    expect(answer.status()).toBe(401);
    expect(answer.headers()["cache-control"]).toBe("no-store");
  });
});

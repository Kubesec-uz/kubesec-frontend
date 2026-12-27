import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { ADMIN, WEB } from "./env.ts";
import { register, signInStaff } from "./people.ts";
import { ADMIN_T, LOCALES, png, PSQL, sql, WEB_T } from "./tools.ts";

/**
 * The feedback button against the running stack (step 22): signed-out visitors in Uzbek, Russian
 * and English, one of them with a screenshot, and a learner. The administrator reads the messages
 * and the picture; the object store refuses the picture to everybody else, before and after the
 * message is deleted. With `KUBESEC_STACK_PSQL` also what the database keeps of the address.
 */

const RUN = randomUUID().slice(0, 8);
const S3 = WEB.replace("://", "://s3.");
const t = ADMIN_T.uz.feedback;

test("feedback: visitors in uz, ru and en and a learner write, the administrator reads and deletes", async ({
  browser,
}) => {
  // One staff sign-in, up to 30 s for a fresh one-time code.
  test.setTimeout(180_000);
  const consoles: string[] = [];
  const image = png(740, true); // about 1.6 MiB, more than a Server Action takes by default
  for (const locale of LOCALES) {
    const words = WEB_T[locale].feedback;
    const context = await browser.newContext({ baseURL: WEB });
    const page = await context.newPage();
    page.on("console", (message) => consoles.push(message.text()));
    await page.goto(`/${locale}/courses?token=${RUN}#part`);
    await page.getByRole("button", { name: words.open, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").fill(`<b>${RUN}</b> ${locale}`);
    if (locale === "uz") {
      await page
        .getByTestId("feedback-screenshot")
        .setInputFiles({ name: "ekran.png", mimeType: "image/png", buffer: image });
    }
    await dialog.getByRole("button", { name: words.send }).click();
    await expect(page.getByText(words.sent, { exact: true })).toBeVisible();
    await context.close();
  }
  const learner = await register(browser, "Fikrchi");
  await learner.page.goto(`${WEB}/uz/courses`);
  await learner.page.getByRole("button", { name: WEB_T.uz.feedback.open, exact: true }).click();
  await learner.page.getByRole("dialog").getByRole("textbox").fill(`${RUN} learner`);
  await learner.page
    .getByRole("dialog")
    .getByRole("button", { name: WEB_T.uz.feedback.send })
    .click();
  await expect(learner.page.getByText(WEB_T.uz.feedback.sent, { exact: true })).toBeVisible();
  await learner.context.close();

  const { page, context } = await signInStaff(browser, "admin@kubesec.example", "admin");
  page.on("console", (message) => consoles.push(message.text()));
  await page.goto(`${ADMIN}/feedback?q=${RUN}`);
  const rows = page.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(5);
  await expect(page.getByRole("table")).toContainText("/ru/courses");
  await expect(page.getByRole("table")).not.toContainText("token=");

  await page.getByRole("link", { name: `<b>${RUN}</b> uz` }).click();
  await page.waitForURL(/\/feedback\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").at(-1) ?? "";
  await expect(page.getByTestId("feedback-text")).toHaveText(`<b>${RUN}</b> uz`);
  const picture = page.getByRole("img", { name: t.screenshotAlt });
  await expect
    .poll(() => picture.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  const address = `${ADMIN}/api/feedback/${id}/screenshot`;
  const loaded = await page.request.get(address);
  expect(loaded.headers()["cache-control"]).toBe("private, no-store");
  expect(Buffer.compare(await loaded.body(), image)).toBe(0);

  const stranger = await browser.newContext();
  const stored = `${S3}/kubesec-certificates/feedback/${id}`;
  expect((await stranger.request.get(stored)).status()).toBe(403);
  const seen = await stranger.request.get(address, { maxRedirects: 0 });
  expect(seen.headers()["content-type"] ?? "").not.toContain("image/");
  if (PSQL) {
    expect(sql(`SELECT page, image_stored FROM feedback.messages WHERE id = '${id}'`)).toEqual([
      ["/uz/courses", "t"],
    ]);
  }

  await page.getByRole("button", { name: t.markDone }).click();
  await expect(page.getByText(t.status.done, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: t.delete, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: t.delete }).click();
  await page.waitForURL(/\/feedback(\?.*)?$/);
  expect((await page.request.get(address)).status()).toBe(404);
  expect((await stranger.request.get(stored)).status()).toBe(403);
  expect(consoles.filter((text) => /content security policy/i.test(text))).toEqual([]);
  await stranger.close();
  await context.close();
});

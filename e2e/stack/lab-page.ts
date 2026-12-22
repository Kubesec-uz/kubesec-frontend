import { expect, type Browser, type Page } from "@playwright/test";
import { ADMIN, DEV_PASSWORD, WEB } from "./env.ts";
import { signInStaff } from "./people.ts";

/** The lab page of the stack tests, for the seeded learner in the sample course. */

export const COURSE = "namuna-kurs-1";
export const LEARNER = "learner@kubesec.example";

/** The seeded learner (no one-time code), enrolled in the sample course. */
export async function learner(browser: Browser) {
  const context = await browser.newContext({ baseURL: WEB });
  const page = await context.newPage();
  await page.goto(`${WEB}/login`);
  await page.getByLabel("Email").fill(LEARNER);
  await page.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await page.waitForURL(
    (url) => url.origin === WEB && !/^(\/(uz|ru|en))?\/login/.test(url.pathname),
  );
  await page.goto(`${WEB}/courses/${COURSE}`);
  const enrol = page.getByRole("button", { name: "Kursga yozilish" }).first();
  if (await enrol.isVisible()) {
    await enrol.click();
    await page.waitForURL(new RegExp(`/learn/${COURSE}`));
  }
  return { context, page };
}

/**
 * Publishes a seed lab's version in the admin app, as an administrator does: the stack publishes
 * only the labs the catalogue marks `ready`, and a draft (logs-find-crash, the linux seed lab) waits
 * for an administrator (backend D-188). Does nothing when the lab is already published.
 */
export async function publishSeedLab(browser: Browser, id: string) {
  const { context, page } = await signInStaff(browser, "admin@kubesec.example", "admin");
  await page.goto(`${ADMIN}/labs/templates/${id}`);
  const status = page.getByText(/^(Qoralama|Sinovda|Nashr qilingan|Oʻchirilgan): /).first();
  await expect(status).toBeVisible();
  if (!(await status.textContent())?.startsWith("Nashr qilingan")) {
    await page.getByRole("button", { name: "Nashr qilish", exact: true }).click();
    await page.getByRole("button", { name: "Ha, nashr qilish" }).click();
    await expect(page.getByText(/^Nashr qilingan: /).first()).toBeVisible();
  }
  await context.close();
}

export const terminal = (page: Page) => page.getByRole("region", { name: "Lab terminali" });
export const terminalRows = (page: Page) => terminal(page).locator(".xterm-rows");

/**
 * Opens the lesson's lab and starts a new session: one an earlier run left live is stopped first,
 * and an ended one offers "Qayta boshlash".
 */
export async function startSession(page: Page, lesson: string) {
  await page.goto(`${WEB}/learn/${COURSE}/lab/${lesson}`);
  const start = page
    .getByRole("button", { name: "Labni boshlash" })
    .or(page.getByRole("button", { name: "Qayta boshlash" }));
  const stop = page.getByRole("button", { name: "Labni toʻxtatish" });
  await expect(start.or(stop).first()).toBeVisible({ timeout: 30_000 });
  if (await stop.first().isVisible()) await stopLab(page);
  await start.first().click();
}

export async function stopLab(page: Page) {
  await page.getByRole("button", { name: "Labni toʻxtatish" }).first().click();
  await page
    .getByRole("dialog", { name: "Labni toʻxtatasizmi?" })
    .getByRole("button", { name: "Ha, toʻxtatish" })
    .click();
  await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible({
    timeout: 30_000,
  });
}

/** A failed run's result region: "{met} / {total} shart bajarildi". */
export const FAILED = /^\d+ \/ \d+ shart bajarildi$/;

/**
 * Clicks "Tekshirish" and returns the result region once one named `name` shows. Name the result
 * you expect: a failed run's region stays on the page until the next run's result replaces it, so
 * "whichever result shows" could be the previous one.
 */
export async function check(page: Page, name: string | RegExp) {
  await page.getByRole("button", { name: "Tekshirish", exact: true }).click();
  const result = page.getByRole("region", { name });
  await expect(result).toBeVisible({ timeout: 120_000 });
  return result;
}

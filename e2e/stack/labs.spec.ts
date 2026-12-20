import { expect, test, type Browser, type Page } from "@playwright/test";
import { DEV_PASSWORD, WEB } from "./env.ts";

/**
 * The labs against the running stack (step 13): core-api, lab-orchestrator, lab-checker and
 * terminal-gateway on the stack's fake driver (kubesec-deploy runs `KUBESEC_LABS_DRIVER: fake`,
 * backend D-129), the seed labs imported as published (`KUBESEC_DEV_AUTOPUBLISH_LABS`). The fake
 * makes environments at once, its shell echoes, and the checker's commands get empty answers; the
 * `answer` check is graded for real against the session's own seed.
 */

const COURSE = "namuna-kurs-1";
const SIMULATED = /^Simulyatsiya: bu sessiya haqiqiy muhitda ishlamayapti/;

/** The seeded learner (no one-time code), enrolled in the sample course. */
async function learner(browser: Browser) {
  const context = await browser.newContext({ baseURL: WEB });
  const page = await context.newPage();
  await page.goto(`${WEB}/login`);
  await page.getByLabel("Email").fill("learner@kubesec.example");
  await page.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await page.waitForURL((url) => url.origin === WEB && !url.pathname.startsWith("/login"));
  await page.goto(`${WEB}/courses/${COURSE}`);
  const enrol = page.getByRole("button", { name: "Kursga yozilish" }).first();
  if (await enrol.isVisible()) {
    await enrol.click();
    await page.waitForURL(new RegExp(`/learn/${COURSE}`));
  }
  return { context, page };
}

const terminalRows = (page: Page) =>
  page.getByRole("region", { name: "Lab terminali" }).locator(".xterm-rows");

/**
 * Starts the lesson's lab (stopping one an earlier run left live; an ended one offers "Qayta
 * boshlash") and waits for its shell.
 */
async function startLab(page: Page, lesson: string) {
  await page.goto(`${WEB}/learn/${COURSE}/lab/${lesson}`);
  const start = page
    .getByRole("button", { name: "Labni boshlash" })
    .or(page.getByRole("button", { name: "Qayta boshlash" }));
  const stop = page.getByRole("button", { name: "Labni toʻxtatish" });
  await expect(start.or(stop).first()).toBeVisible({ timeout: 30_000 });
  if (await stop.first().isVisible()) await stopLab(page);
  await start.first().click();
  await expect(terminalRows(page)).toContainText("student@lab:~$", { timeout: 60_000 });
  await expect(page.getByText(SIMULATED)).toBeVisible();
}

/** Types into the terminal through the gateway; the fake shell echoes it back. */
async function typeInTerminal(page: Page, text: string) {
  await page.getByRole("region", { name: "Lab terminali" }).locator(".xterm").click();
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
  await expect(terminalRows(page)).toContainText(text);
}

/** Opens `url` as a WebSocket from `page` and resolves with the close code. */
function closeCode(page: Page, url: string) {
  return page.evaluate(
    (address) =>
      new Promise<number>((resolve) => {
        const socket = new WebSocket(address);
        socket.onclose = (event) => resolve(event.code);
      }),
    url,
  );
}

async function stopLab(page: Page) {
  await page.getByRole("button", { name: "Labni toʻxtatish" }).first().click();
  await page
    .getByRole("dialog", { name: "Labni toʻxtatasizmi?" })
    .getByRole("button", { name: "Ha, toʻxtatish" })
    .click();
  await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible({
    timeout: 30_000,
  });
}

test.describe.configure({ mode: "serial" });

test("labs: each seed lab starts, its terminal goes through the gateway, the checker answers", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const { context, page } = await learner(browser);

  const sockets: string[] = [];
  page.on("websocket", (socket) => sockets.push(socket.url()));

  // lab-01, logs-find-crash (linux): a wrong ID is graded wrong; the service and HTTP checks
  // explain what is still broken.
  await startLab(page, "lab-01");
  await typeInTerminal(page, "journalctl -t payment-api");

  // The terminal's ticket works once: the same address again is closed with 4401. A page of
  // another site is refused before the upgrade (403; the browser reports 1006).
  const used = sockets.find((url) => url.includes("/terminal/v1/sessions/"));
  expect(used, "the terminal's socket").toBeTruthy();
  expect(new URL(used!).host).toBe(`terminal.${new URL(WEB).host}`);
  expect(await closeCode(page, used!)).toBe(4401);
  const elsewhere = await context.newPage();
  await elsewhere.goto(WEB.replace("://", "://mail."));
  expect(await closeCode(elsewhere, used!)).toBe(1006);
  await elsewhere.close();
  await typeInTerminal(page, "echo still-open");
  await page.getByLabel("Xato ID").fill("ERR-00000");
  await page.getByRole("button", { name: "Tekshirish", exact: true }).click();
  const run = page.getByRole("region", { name: /^\d+ \/ 3 shart bajarildi$/ });
  await expect(run).toBeVisible({ timeout: 30_000 });
  await expect(run).toContainText("«Xato ID» uchun javob noto'g'ri.");
  await expect(run).toContainText("payment-api xizmati ishlamayapti.");
  await stopLab(page);

  // lab-02 and lab-03 (k8s): a run grades every check and explains each one that failed.
  for (const lesson of ["lab-02", "lab-03"]) {
    await startLab(page, lesson);
    await typeInTerminal(page, "kubectl get pods -n team-a");
    await page.getByRole("button", { name: "Tekshirish", exact: true }).click();
    await expect(page.getByRole("region", { name: /^\d+ \/ 3 shart bajarildi$/ })).toBeVisible({
      timeout: 30_000,
    });
    await stopLab(page);
  }
  await context.close();
});

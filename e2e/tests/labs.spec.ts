import { expect, test, type Page } from "@playwright/test";
import { ANSWER } from "../api/labs.ts";
import {
  click,
  expectAccessible,
  fakeTerminal,
  labControl,
  longerThanFiveSeconds,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * The lab page and the playgrounds on the fixture API (step 13): every session state, the
 * terminal on a socket the test plays, the checks, and the limits. The fixture moves sessions on
 * timers; `labControl` moves them the rest of the way.
 */

const LAB = "/uz/learn/pod-security-standards/lab/pod-security-03";
const PASSED = "Lab bajarildi — 10 daqiqadan soʻng yopiladi";

/** Opens the lab as a new learner (`role`: the fixture's name rules) with the fake terminal. */
async function openLab(page: Page, role = "aziza") {
  const terminal = await fakeTerminal(page);
  const user = await signIn(page, { role, to: LAB });
  return { user, terminal };
}

async function startLab(page: Page) {
  await click(page, page.getByRole("button", { name: "Labni boshlash" }));
}

const rows = (page: Page) =>
  page.getByRole("region", { name: "Lab terminali" }).locator(".xterm-rows");

test("lab: starts, provisions, and opens the terminal on the gateway with resize and input", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const { terminal } = await openLab(page);
  const start = page.getByRole("region", { name: "Muhitni ishga tushiring" });
  await expect(start).toContainText("Kubernetes klaster, 45 daqiqa");
  await expect(page.getByRole("heading", { name: "Vazifalar" })).toBeVisible();
  // The answer input waits for an environment.
  await expect(page.getByLabel("Xato ID")).toBeDisabled();

  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");
  const status = page.getByRole("banner").getByRole("status");
  await expect(status).toHaveText("muhit tayyor");
  await expect(page.getByRole("banner")).toContainText(/Qolgan vaqt: 4[45]:\d\d/);
  await expect(page.getByLabel("Xato ID")).toBeEnabled();

  // The size goes to the gateway after `ready`; keystrokes go as binary frames.
  await expect
    .poll(() => terminal.received.find((m) => typeof m !== "string" && m.type === "resize"))
    .toMatchObject({ type: "resize", cols: expect.any(Number), rows: expect.any(Number) });
  await click(page, page.getByRole("region", { name: "Lab terminali" }));
  await page.keyboard.type("kubectl get events -n team-a");
  await page.keyboard.press("Enter");
  await expect.poll(() => terminal.input()).toContain("kubectl get events -n team-a\r");
  await expect(rows(page)).toContainText("kubectl get events -n team-a");
  expect(terminal.connections()).toBe(1);
  errors.expectNone();
});

test("lab: a failed run explains each check; the right answer and a fixed environment pass", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const { user } = await openLab(page);
  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");

  await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
  const failed = page.getByRole("region", { name: "0 / 3 shart bajarildi" });
  await expect(failed).toBeVisible();
  await expect(failed).toContainText("«Xato ID» maydoniga javob yozing.");
  await expect(failed).toContainText("Privileged pod hali ham yaratilishi mumkin.");
  await expect(failed).toContainText("debug podi Running holatida emas.");
  // The tasks show the same, check by check.
  const tasks = page.getByRole("main");
  await expect(tasks).toContainText("Privileged pod rad etiladi: bajarilmadi");

  // A wrong answer is graded as wrong; the hints open from the card.
  await page.getByLabel("Xato ID").fill("ERR-00000");
  await click(page, failed.getByRole("button", { name: "Qayta tekshirish" }));
  const again = page.getByRole("region", { name: "0 / 3 shart bajarildi" });
  await expect(again).toContainText("Kiritilgan ID mos kelmadi.");
  await click(page, again.getByRole("button", { name: "Maslahat" }));
  await expect(page.locator("#lab-hints")).toBeFocused();
  await expect(page.locator("#lab-hints")).toContainText("kubectl get events -n team-a");

  // The learner fixes the environment (the fixture's checker now sees it) and finds the ID.
  await labControl(page, user, { solved: true });
  await page.getByLabel("Xato ID").fill(ANSWER.toLowerCase());
  await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
  const passed = page.getByRole("region", { name: PASSED });
  await expect(passed).toBeVisible();
  await expect(passed).toContainText("100 / 100 ball");
  await expect(page.getByRole("button", { name: "Tekshirish", exact: true })).toHaveCount(0);
  await expect(tasks).toContainText("Xato ID topildi: bajarildi");
  // The passed lab stays for a while, and its stop button ends it now.
  await click(page, passed.getByRole("button", { name: "Labni toʻxtatish" }));
  const ended = page.getByRole("region", { name: "Sessiya yakunlandi" });
  await expect(ended).toContainText("Natija: bajarildi.");
  await expect(page.getByRole("region", { name: "Lab terminali" })).toHaveCount(0);
  errors.expectNone();
});

test("lab: a full pool queues with the position, then provisions step by step", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const { user } = await openLab(page, "band");
  await startLab(page);
  const queued = page.getByRole("region", { name: "Navbatda: 2-oʻrin" });
  await expect(queued).toContainText("Taxminan 6 daqiqa.");
  await labControl(page, user, { set: "queued", position: 1 });
  await expect(page.getByRole("region", { name: "Navbatda: 1-oʻrin" })).toBeVisible();

  await labControl(page, user, { set: "provisioning", hold: true });
  const provisioning = page.getByRole("region", { name: "Muhit tayyorlanmoqda…" });
  await expect(provisioning).toContainText("Virtual klaster yaratilmoqda");
  await expect(provisioning).toContainText("Tarmoq siyosatlari qoʻllanmoqda");
  await expect(provisioning.getByRole("progressbar")).toBeVisible();
  await labControl(page, user, { set: "provisioning" });
  await expect(rows(page)).toContainText("student@lab:~$");
  errors.expectNone();
});

test("lab: the queue can be left", async ({ page }) => {
  const errors = watchErrors(page);
  await openLab(page, "band");
  await startLab(page);
  const queued = page.getByRole("region", { name: "Navbatda: 2-oʻrin" });
  await click(page, queued.getByRole("button", { name: "Bekor qilish" }));
  await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible();
  errors.expectNone();
});

test("lab: a failed provisioning shows its code, and a retry starts again", async ({ page }) => {
  const errors = watchErrors(page);
  const { user } = await openLab(page);
  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");
  // The fixture fails the live session as a broken lab runtime would: the code's reason, then
  // the code itself for support.
  await labControl(page, user, { set: "error", errorCode: "LAB-RUNTIME" });
  const failed = page.getByRole("region", { name: "Muhitni yaratib boʻlmadi" });
  await expect(failed).toContainText(
    "Lab serverlari hozir ishlamayapti, biz buni tuzatyapmiz. Birozdan soʻng qayta urinib " +
      "koʻring. Xato kodi: LAB-RUNTIME. Bu sizning xatoyingiz emas.",
  );
  await expect(failed.getByRole("link", { name: "Yordam" })).toBeVisible();
  await click(page, failed.getByRole("button", { name: "Qayta urinish" }));
  await expect(rows(page)).toContainText("student@lab:~$");
  errors.expectNone();
});

test("lab: the last minutes warn and extend; expiry ends the session; it can start again", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const { user } = await openLab(page);
  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");

  await labControl(page, user, { expiresIn: 240 });
  const warning = page.getByRole("region", { name: "Sessiya tugayapti" });
  await expect(warning).toContainText("4 daqiqa qoldi");
  await expect(page.getByRole("region", { name: /Bildirishnomalar/ })).toContainText(
    "Sessiya tugashiga 4 daqiqa qoldi",
  );
  await click(page, warning.getByRole("button", { name: "Uzaytirish (+15 daq)" }));
  await expect(warning).toBeHidden();
  await expect(page.getByRole("banner")).toContainText(/Qolgan vaqt: 1[89]:\d\d/);

  await labControl(page, user, { set: "expired" });
  const ended = page.getByRole("region", { name: "Sessiya yakunlandi" });
  await expect(ended).toContainText("Vaqt tugadi. Muhit oʻchirildi. Natija: bajarilmagan.");
  await expect(page.getByRole("button", { name: "Tekshirish", exact: true })).toHaveCount(0);
  await click(page, ended.getByRole("button", { name: "Qayta boshlash" }));
  await expect(rows(page)).toContainText("student@lab:~$");
  errors.expectNone();
});

test("lab: a simulated session says so", async ({ page }) => {
  const errors = watchErrors(page);
  const { user } = await openLab(page);
  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");
  await labControl(page, user, { simulated: true });
  await expect(
    page.getByText(/^Simulyatsiya: bu sessiya haqiqiy muhitda ishlamayapti/),
  ).toBeVisible();
  errors.expectNone();
});

test("lab: the terminal reconnects after a drop and says why it closed otherwise", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const { terminal } = await openLab(page);
  await startLab(page);
  await expect(rows(page)).toContainText("student@lab:~$");
  const status = page.getByRole("banner").getByRole("status");

  // The gateway restarts (1001): a new ticket and a new connection, by themselves.
  terminal.close(1001);
  await expect.poll(() => terminal.connections()).toBe(2);
  await expect(status).toHaveText("muhit tayyor");

  // A warning before an idle close, then the close (4408) and a manual reconnect.
  terminal.send({ type: "closing", reason: "idle", inSeconds: 30 });
  await expect(
    page.getByText("Faollik boʻlmagani uchun terminal 30 soniyadan soʻng yopiladi."),
  ).toBeVisible();
  terminal.close(4408);
  await expect(page.getByText("Terminal faollik boʻlmagani uchun yopildi.")).toBeVisible();
  await expect(status).toHaveText("ulanmoqda…");
  await click(page, page.getByRole("button", { name: "Qayta ulanish" }));
  await expect.poll(() => terminal.connections()).toBe(3);
  await expect(status).toHaveText("muhit tayyor");

  // Another tab took the terminal (4409).
  terminal.close(4409);
  await expect(page.getByText("Terminal boshqa oynada ochildi.")).toBeVisible();
  // Three connections, each on a ticket of its own: the manual reconnect never reopened the
  // closed connection's address (a used ticket, refused with 4401 and retried).
  expect(terminal.connections()).toBe(3);
  expect(new Set(terminal.urls()).size).toBe(3);
  errors.expectNone();
});

test("lab: a lesson whose lab is not published yet says so", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/learn/pod-security-standards/lab/pod-security-01" });
  await expect(page.getByText("Bu lab hali tayyor emas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Labni boshlash" })).toHaveCount(0);
  errors.expectNone();
});

test("lab: a full queue is explained by its own code", async ({ page }) => {
  const errors = watchErrors(page);
  await openLab(page, "navbat");
  await startLab(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Navbat toʻla: hozir juda koʻp lab ishlayapti. Birozdan soʻng urinib koʻring.",
  );
  errors.expectNone();
});

test("lab: the day's minutes used up are explained", async ({ page }) => {
  const errors = watchErrors(page);
  await openLab(page, "tugagan");
  await startLab(page);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Bugungi lab vaqtingiz tugadi. Ertaga davom eting.",
  );
  errors.expectNone();
});

for (const width of [1440, 390]) {
  test(`lab states @${width}: no overflow, no axe violations`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = watchErrors(page);
    const { user } = await openLab(page, "band");
    await expect(page.getByRole("region", { name: "Muhitni ishga tushiring" })).toBeVisible();
    await expectAccessible(page, width);

    await startLab(page);
    await expect(page.getByRole("region", { name: "Navbatda: 2-oʻrin" })).toBeVisible();
    await expectAccessible(page, width);

    await labControl(page, user, { set: "provisioning", hold: true });
    await expect(page.getByRole("region", { name: "Muhit tayyorlanmoqda…" })).toBeVisible();
    await expectAccessible(page, width);

    await labControl(page, user, { set: "provisioning", simulated: true });
    await expect(rows(page)).toContainText("student@lab:~$");
    await labControl(page, user, { expiresIn: 200 });
    await expect(page.getByRole("region", { name: "Sessiya tugayapti" })).toBeVisible();
    await expectAccessible(page, width);
    // The toast of the last minutes would cover the cards below at 390px.
    const toasts = page.getByRole("region", { name: /Bildirishnomalar/ });
    await click(page, toasts.getByRole("button", { name: "Yopish" }));
    await expect(toasts.getByText("Sessiya tugashiga 4 daqiqa qoldi")).toHaveCount(0);

    await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
    await expect(page.getByRole("region", { name: "0 / 3 shart bajarildi" })).toBeVisible();
    await expectAccessible(page, width);

    await labControl(page, user, { solved: true });
    await page.getByLabel("Xato ID").fill(ANSWER);
    await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
    await expect(page.getByRole("region", { name: PASSED })).toBeVisible();
    await expectAccessible(page, width);
    // A passed session's last minutes raise no toast, as the page's own warning: a warning toast
    // stays until closed, over "Labni toʻxtatish" (top right). The banner shows the new end.
    await labControl(page, user, { expiresIn: 200 });
    await expect(page.getByRole("banner")).toContainText(/Qolgan vaqt: 03:\d\d/);
    await expect(toasts.getByText("Sessiya tugashiga 4 daqiqa qoldi")).toHaveCount(0);

    await click(
      page,
      page.getByRole("region", { name: PASSED }).getByRole("button", { name: "Labni toʻxtatish" }),
    );
    await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible();
    await expectAccessible(page, width);

    // "band" waits in the queue again; the fixture fails it there.
    // The stop's answer may come after its event: the button waits for it.
    const restart = page.getByRole("button", { name: "Qayta boshlash" });
    await expect(restart).toBeEnabled();
    await click(page, restart);
    await expect(page.getByRole("region", { name: "Navbatda: 2-oʻrin" })).toBeVisible();
    await labControl(page, user, { set: "error" });
    await expect(page.getByRole("region", { name: "Muhitni yaratib boʻlmadi" })).toBeVisible();
    await expectAccessible(page, width);
    errors.expectNone();
  });
}

test.describe("motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("lab states: nothing moves for longer than 5 s", async ({ page }) => {
    const errors = watchErrors(page);
    const { user } = await openLab(page, "band");
    const check = async () => expect(await longerThanFiveSeconds(page)).toEqual([]);
    await startLab(page);
    await expect(page.getByRole("region", { name: "Navbatda: 2-oʻrin" })).toBeVisible();
    await check();
    await labControl(page, user, { set: "provisioning", hold: true });
    await expect(page.getByRole("region", { name: "Muhit tayyorlanmoqda…" })).toBeVisible();
    await check();
    await labControl(page, user, { set: "provisioning" });
    await expect(rows(page)).toContainText("student@lab:~$");
    await labControl(page, user, { expiresIn: 200 });
    await expect(page.getByRole("region", { name: "Sessiya tugayapti" })).toBeVisible();
    await check();
    await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
    await expect(page.getByRole("region", { name: "0 / 3 shart bajarildi" })).toBeVisible();
    await check();
    await labControl(page, user, { solved: true });
    await page.getByLabel("Xato ID").fill(ANSWER);
    await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
    await expect(page.getByRole("region", { name: PASSED })).toBeVisible();
    await check();
    errors.expectNone();
  });
});

test("playgrounds: a card starts its playground; the servers list leads back to it", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await fakeTerminal(page);
  await signIn(page, { to: "/play/free" });
  await click(page, page.getByRole("button", { name: /Kubernetes 1 node/ }));
  await expect(page).toHaveURL(/\/play\/sessions\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Kubernetes 1 node", level: 1 })).toBeVisible();
  await expect(rows(page)).toContainText("student@lab:~$");
  // A playground has no tasks and nothing to check.
  await expect(page.getByRole("button", { name: "Tekshirish", exact: true })).toHaveCount(0);
  const session = page.url();

  await page.goto("/uz/play/servers");
  const live = page.getByRole("region", { name: "Faol" });
  await expect(live).toContainText("Kubernetes 1 node");
  await expect(live).toContainText("Faol");
  await click(page, live.getByRole("link", { name: /Ochish/ }));
  await expect(page).toHaveURL(session);

  const stop = page.getByRole("banner").getByRole("button", { name: "Labni toʻxtatish" });
  await click(page, stop);
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Ha, toʻxtatish" }));
  await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible();
  await page.goto("/uz/play/servers");
  await expect(page.getByRole("region", { name: "Oldingilari" })).toContainText("Toʻxtatilgan");
  errors.expectNone();
});

test("playgrounds: the plan and the one live session are explained; the server card starts a VM", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await fakeTerminal(page);
  await signIn(page, { to: "/play/free" });
  await click(page, page.getByRole("button", { name: /Falco runtime/ }));
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Falco runtime: Bu lab Pro tarifida ochiladi.",
  );

  await click(page, page.getByRole("button", { name: "+ YANGI SERVER YARATISH" }));
  await expect(page).toHaveURL(/\/play\/sessions\//);
  await expect(page.getByRole("heading", { name: "Ubuntu server", level: 1 })).toBeVisible();
  await expect(rows(page)).toContainText("student@lab:~$");

  // One live session per user: another start is refused with the reason.
  await page.goto("/uz/play/free");
  await click(page, page.getByRole("button", { name: "KLASTERNI ISHGA TUSHIRISH" }));
  await expect(page.getByText("Sizda boshqa faol lab bor. Avval uni yakunlang.")).toBeVisible();
  errors.expectNone();
});

for (const width of [1440, 390]) {
  test(`playground session and servers @${width}: no overflow, no axe violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = watchErrors(page);
    await fakeTerminal(page);
    await signIn(page, { to: "/play/free" });
    await click(page, page.getByRole("button", { name: /Ubuntu server/ }));
    await expect(rows(page)).toContainText("student@lab:~$");
    await expectAccessible(page, width);
    await page.goto("/uz/play/servers");
    await expect(page.getByRole("region", { name: "Faol" })).toBeVisible();
    await expectAccessible(page, width);
    errors.expectNone();
  });
}

test("lab events: the web server's stream needs the session's owner", async ({ page, browser }) => {
  const errors = watchErrors(page);
  await openLab(page);
  const stream = page.waitForRequest(/\/labs\/sessions\/[0-9a-f-]{36}\/events$/);
  await startLab(page);
  const id = /sessions\/([0-9a-f-]{36})\/events/.exec((await stream).url())?.[1] ?? "";
  await expect(rows(page)).toContainText("student@lab:~$");
  expect(id).toMatch(/^[0-9a-f-]{36}$/);
  // The owner's stream starts with a snapshot of the session.
  const own = await page.evaluate(async (path) => {
    const controller = new AbortController();
    const answer = await fetch(path, { signal: controller.signal });
    const reader = answer.body!.getReader();
    const { value } = await reader.read();
    controller.abort();
    return {
      status: answer.status,
      type: answer.headers.get("content-type"),
      first: new TextDecoder().decode(value),
    };
  }, `/labs/sessions/${id}/events`);
  expect(own.status).toBe(200);
  expect(own.type).toContain("text/event-stream");
  expect(own.first).toMatch(/^id: 1\nevent: snapshot\ndata: \{/);
  expect(own.first).not.toContain("Bearer");

  expect((await page.request.get("/labs/sessions/not-a-uuid/events")).status()).toBe(404);
  // Signed out: 401; another learner: 404, as core-api answers.
  const guest = await browser.newContext();
  expect((await guest.request.get(`/labs/sessions/${id}/events`)).status()).toBe(401);
  await guest.close();
  const other = await browser.newPage();
  await signIn(other);
  expect((await other.request.get(`/labs/sessions/${id}/events`)).status()).toBe(404);
  await other.close();
  errors.expectNone();
});

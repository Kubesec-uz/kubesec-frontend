import { expect, test, type Page } from "@playwright/test";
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
 * The learners' lab catalogue, /play "Topshiriqli lablar" (step 15, D-191; the v2.4 Labs board,
 * step 16), on the fixture API. The fixture offers nine labs: Bash skriptlar 1, Kubernetes asoslari
 * 6 (one Pro), Kubernetes xavfsizligi 2 (with the course pod-security-standards); the seven other
 * tracks are "Tez orada", Git with ten labs in preparation.
 */

const LABS = 9;
const POD_LOGS = "Pod loglarini oʻqing";

const stats = (page: Page) => page.getByRole("region", { name: "Lablardagi natijalaringiz" });
const track = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const cards = (page: Page) => page.getByRole("main").getByRole("article");
const card = (page: Page, title: string) => page.getByRole("article", { name: title });
const banner = (page: Page, title: string) =>
  page.getByRole("region", { name: title }).filter({ hasText: "FAOL SESSIYA" });
/** The filters' query, as the address shows it. */
const query = (page: Page) => new URL(page.url()).search;

test("catalogue: hero with stats and tabs, tracks in order, cards and the tracks to come", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/play" });
  await expect(page.getByRole("heading", { name: "Amaliyot", level: 1 })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Amaliyot boʻlimlari" });
  await expect(tabs.getByRole("link", { name: "Topshiriqli lablar" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(tabs.getByRole("link", { name: "Erkin muhitlar" })).toHaveAttribute(
    "href",
    "/uz/play/free",
  );
  await expect(tabs.getByRole("link", { name: "CTF arena" })).toHaveAttribute("href", "/uz/ctf");

  // The numbers come from the API: nothing passed yet, the whole day's limit left.
  await expect(stats(page)).toContainText(
    `BAJARILGAN LABLAR0 / ${LABS}barcha yoʻnalishlar boʻyicha`,
  );
  await expect(stats(page)).toContainText("JARAYONDA0tugallanmagan sessiya");
  await expect(stats(page)).toContainText("LABLARDAN KUBE BALL0shu oyda +0");
  await expect(stats(page)).toContainText("BUGUNGI LIMIT90 daqlab vaqti qoldi");

  // One section per track with labs, in the tracks' order; easy labs first.
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Bash skriptlar",
    "Kubernetes asoslari",
    "Kubernetes xavfsizligi",
    "Tez orada",
  ]);
  const bash = card(page, "Argumentli birinchi skript");
  await expect(bash).toContainText("Oson");
  await expect(bash).toContainText("Konteyner");
  await expect(bash).toContainText("10 daq");
  await expect(bash).toContainText("20 ball");
  await expect(bash).toContainText("Yangi");
  await expect(
    bash.getByRole("button", { name: "Boshlash: Argumentli birinchi skript" }),
  ).toBeVisible();
  await expect(card(page, POD_LOGS)).toContainText("Kubernetes");

  // A track with a course links it; the others have no link.
  const security = track(page, "Kubernetes xavfsizligi");
  await expect(security).toContainText("0 / 2 bajarildi");
  await expect(
    security.getByRole("link", { name: /^Kurs sifatida oʻtish.*Pod Security Standards$/ }),
  ).toHaveAttribute("href", "/uz/courses/pod-security-standards");
  await expect(track(page, "Bash skriptlar").getByRole("link")).toHaveCount(0);
  await expect(card(page, "Ochiq qolgan API kalit")).toContainText("50 ball");
  await expect(card(page, "Privileged podni tuzating")).toContainText("Oʻrta");

  // Four cards, then "Hammasi (6)"; it opens the rest (the Pro lab leads to the plans).
  const basics = track(page, "Kubernetes asoslari");
  await expect(basics.getByRole("article")).toHaveCount(4);
  const more = basics.getByRole("button", { name: "Hammasi (6): Kubernetes asoslari" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await click(page, more);
  await expect(basics.getByRole("article")).toHaveCount(6);
  const less = basics.getByRole("button", { name: "Qisqartirish: Kubernetes asoslari" });
  await expect(less).toHaveAttribute("aria-expanded", "true");
  const pro = card(page, "StatefulSet va headless Service");
  await expect(pro).toContainText("PRO");
  await expect(pro.getByRole("link", { name: /^Tariflarni koʻrish/ })).toHaveAttribute(
    "href",
    "/uz/pricing",
  );
  await click(page, less);
  await expect(basics.getByRole("article")).toHaveCount(4);

  // The tracks with no published lab yet, and how many of theirs are being prepared.
  const soon = track(page, "Tez orada");
  await expect(soon).toContainText("Bu yoʻnalishlarning lablari tayyorlanmoqda.");
  await expect(soon.getByRole("listitem")).toHaveCount(7);
  const upcoming = (name: string) =>
    soon.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(upcoming("Linux asoslari")).toContainText("TEZ KUNDA");
  await expect(upcoming("Linux asoslari")).toContainText("Lablar rejalashtirilmoqda");
  await expect(upcoming("Git")).toContainText("10 ta lab tayyorlanmoqda");
  // No live session: no banner.
  await expect(page.getByText("FAOL SESSIYA")).toHaveCount(0);
  errors.expectNone();
});

test("catalogue: the filters live in the address and survive a reload", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/play" });
  const difficulty = page.getByRole("radiogroup", { name: "Qiyinlik" });

  await click(page, difficulty.getByRole("radio", { name: "Qiyin" }));
  await expect.poll(() => query(page)).toBe("?difficulty=hard");
  await expect(cards(page)).toHaveCount(2);
  await expect(track(page, "Bash skriptlar")).toHaveCount(0);
  // "Tez orada" belongs to the whole catalogue, not to a filtered view.
  await expect(track(page, "Tez orada")).toHaveCount(0);

  const search = page.getByRole("searchbox", { name: "Lab qidirish" });
  await click(page, search);
  await page.keyboard.type("secret");
  await expect(cards(page)).toHaveCount(1);
  await expect(card(page, "Ochiq qolgan API kalit")).toBeVisible();
  await expect.poll(() => query(page)).toBe("?q=secret&difficulty=hard");

  await page.reload();
  await expect(search).toHaveValue("secret");
  await expect(difficulty.getByRole("radio", { name: "Qiyin" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(cards(page)).toHaveCount(1);

  // A status nothing has: the empty state, and its button clears every filter.
  await click(page, page.getByRole("button", { name: "Holat: Hammasi" }));
  await click(page, page.getByRole("menuitemradio", { name: "Bajarildi" }));
  await expect.poll(() => query(page)).toBe("?q=secret&difficulty=hard&status=passed");
  await expect(page.getByText("Bu filtrlarga mos lab topilmadi.")).toBeVisible();
  await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }));
  await expect.poll(() => query(page)).toBe("");
  await expect(search).toHaveValue("");
  await expect(cards(page)).toHaveCount(4 + 1 + 2);

  // A chosen track shows all its labs, without the toggle.
  const tracks = page.getByRole("radiogroup", { name: "Yoʻnalish" });
  await click(page, tracks.getByRole("radio", { name: "Kubernetes asoslari" }));
  await expect.poll(() => query(page)).toBe("?track=k8s-basics");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Kubernetes asoslari",
  ]);
  await expect(cards(page)).toHaveCount(6);
  await expect(page.getByRole("button", { name: /^Hammasi \(/ })).toHaveCount(0);
  await page.reload();
  await expect(cards(page)).toHaveCount(6);
  // An address the page does not know is the whole catalogue.
  await page.goto("/uz/play?track=nope&difficulty=x&status=y");
  await expect(cards(page)).toHaveCount(4 + 1 + 2);
  errors.expectNone();
});

test("catalogue: a lab starts without a lesson; the banner and the card lead back; a pass counts", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await fakeTerminal(page);
  const user = await signIn(page, { to: "/play" });
  await click(page, page.getByRole("button", { name: `Boshlash: ${POD_LOGS}` }));
  await expect(page).toHaveURL(/\/play\/sessions\/[0-9a-f-]{36}$/);
  const session = page.url();
  await expect(page.getByRole("heading", { name: POD_LOGS, level: 1 })).toBeVisible();
  // A catalogue lab has its checks.
  await expect(page.getByRole("button", { name: "Tekshirish", exact: true })).toBeVisible();

  // Back in the catalogue: the banner with the time left, and the card in progress.
  // The crumb "Amaliyot" leads to the catalogue.
  const crumbs = page.getByRole("navigation", { name: "Sahifa yoʻli" });
  await click(page, crumbs.getByRole("link", { name: "Amaliyot" }));
  await expect(page).toHaveURL(/\/play$/);
  await expect(banner(page, POD_LOGS)).toContainText(/\d\d:\d\d qoldi/);
  await expect(banner(page, POD_LOGS)).toContainText(
    /Kubernetes asoslari · 0 \/ [1-9]\d* shart bajarildi/,
  );
  await expect(stats(page)).toContainText("JARAYONDA1");
  const own = card(page, POD_LOGS);
  await expect(own).toContainText("Jarayonda");
  await expect(own.getByRole("link", { name: `Davom etish: ${POD_LOGS}` })).toHaveAttribute(
    "href",
    new URL(session).pathname,
  );
  await click(page, banner(page, POD_LOGS).getByRole("link", { name: `Davom etish: ${POD_LOGS}` }));
  await expect(page).toHaveURL(session);

  // The learner solves it and passes: done, its KUBE (all of it this month), the track's progress.
  await labControl(page, user, { solved: true });
  await click(page, page.getByRole("button", { name: "Tekshirish", exact: true }));
  await expect(
    page.getByRole("region", { name: "Lab bajarildi — 10 daqiqadan soʻng yopiladi" }),
  ).toBeVisible();
  await page.goto("/uz/play");
  await expect(stats(page)).toContainText(`BAJARILGAN LABLAR1 / ${LABS}`);
  await expect(stats(page)).toContainText("LABLARDAN KUBE BALL20shu oyda +20");
  await expect(stats(page)).toContainText("JARAYONDA0");
  await expect(card(page, POD_LOGS)).toContainText("✓ Bajarildi");
  await expect(
    card(page, POD_LOGS).getByRole("button", { name: `Qayta yechish: ${POD_LOGS}` }),
  ).toBeVisible();
  await expect(track(page, "Kubernetes asoslari")).toContainText("1 / 6 bajarildi");

  // Stopped: no banner; another start is allowed again.
  await page.goto(session);
  await click(
    page,
    page.getByRole("region", { name: /Lab bajarildi/ }).getByRole("button", {
      name: "Labni toʻxtatish",
    }),
  );
  await expect(page.getByRole("region", { name: "Sessiya yakunlandi" })).toBeVisible();
  await page.goto("/uz/play");
  await expect(page.getByText("FAOL SESSIYA")).toHaveCount(0);
  errors.expectNone();
});

test("catalogue: a used-up day and another live session are explained on the card", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { role: "tugagan", to: "/play" });
  await expect(stats(page)).toContainText("BUGUNGI LIMIT0 daq");
  const bash = card(page, "Argumentli birinchi skript");
  await click(page, bash.getByRole("button", { name: /^Boshlash/ }));
  await expect(bash.getByRole("alert")).toContainText(
    "Bugungi lab vaqtingiz tugadi. Ertaga davom eting.",
  );
  errors.expectNone();
});

for (const width of [1440, 390]) {
  test(`catalogue with a live session @${width}: no overflow, no axe violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = watchErrors(page);
    await fakeTerminal(page);
    await signIn(page, { to: "/play" });
    await click(page, page.getByRole("button", { name: `Boshlash: ${POD_LOGS}` }));
    await expect(page).toHaveURL(/\/play\/sessions\//);
    await page.goto("/uz/play");
    await expect(banner(page, POD_LOGS)).toBeVisible();
    await click(page, page.getByRole("button", { name: "Hammasi (6): Kubernetes asoslari" }));
    await expect(track(page, "Kubernetes asoslari").getByRole("article")).toHaveCount(6);
    await expectAccessible(page, width);
    // The filtered view and its empty state.
    await page.goto("/uz/play?q=zzz");
    await expect(page.getByText("Bu filtrlarga mos lab topilmadi.")).toBeVisible();
    await expectAccessible(page, width);
    errors.expectNone();
  });
}

test.describe("motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("catalogue: nothing moves for longer than 5 s", async ({ page }) => {
    const errors = watchErrors(page);
    await fakeTerminal(page);
    await signIn(page, { to: "/play" });
    await click(page, page.getByRole("button", { name: `Boshlash: ${POD_LOGS}` }));
    await expect(page).toHaveURL(/\/play\/sessions\//);
    await page.goto("/uz/play");
    await expect(banner(page, POD_LOGS)).toBeVisible();
    await click(page, page.getByRole("radio", { name: "Oson" }));
    await expect(cards(page)).toHaveCount(4);
    expect(await longerThanFiveSeconds(page)).toEqual([]);
    errors.expectNone();
  });
});

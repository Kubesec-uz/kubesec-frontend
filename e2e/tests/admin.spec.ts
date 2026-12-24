import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Schemas } from "@kubesec/api-client";
import { ADMIN_URL, API_URL } from "./env";
import {
  click,
  drag,
  expectAccessible,
  moving,
  roundTrip,
  signIn,
  signInAs,
  watchErrors,
} from "./helpers";

/**
 * Key admin flows, clicked with the real mouse, against the fixture API (api/admin.ts). Every test
 * signs in as a new admin and changes only that admin's copy of the data.
 */
const open = (page: Page, to: string) => signIn(page, { app: "admin", to });
const id = (n: number) => `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`;
const COURSE = `/courses/${id(0x7102)}`;

/**
 * The admin's language is the profile's, then the NEXT_LOCALE cookie's, then Accept-Language's
 * (frontend D-19.20). The browser asks for English and the fixture's profiles start in Uzbek: the
 * cookie keeps the signed-out pages Uzbek too, so these tests read the Uzbek texts.
 */
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "NEXT_LOCALE", value: "uz", url: ADMIN_URL }]);
});

/** The user menu at the foot of the sidebar (its name changes with the language, its place does not). */
const accountMenu = (page: Page) => page.getByRole("complementary").getByRole("button");
const localeCookie = async (page: Page) =>
  (await page.context().cookies(ADMIN_URL)).find(({ name }) => name === "NEXT_LOCALE");

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("main").getByRole("button", { name, exact: typeof name === "string" });
const row = (page: Page) => page.locator("tbody tr");

test("sign-in: back to the page that was asked for, and out again", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/users?filter=pro");
  await expect(page).toHaveURL("/signin?callbackUrl=%2Fusers%3Ffilter%3Dpro");
  // The wordmark's ".uz" is the v2.4 Logo board's green for a dark background (D-17.1).
  await expect(page.getByRole("main").getByText(".uz", { exact: true })).toHaveCSS(
    "color",
    "rgb(16, 212, 122)",
  );
  await open(page, "/users?filter=pro");
  await expect(row(page)).toHaveCount(2);

  await click(page, accountMenu(page));
  await click(page, page.getByRole("menuitem", { name: "Chiqish" }));
  await expect(page).toHaveURL("/signin");
  await page.goto("/users");
  await expect(page).toHaveURL(/\/signin\?callbackUrl=/);
  errors.expectNone();
});

test("sign-in: a learner does not get in", async ({ page }) => {
  const lands = "/signin?error=forbidden";
  await signIn(page, { app: "admin", to: "/users", role: "aziza", lands });
  await expect(page.getByRole("main").getByRole("alert")).toContainText("huquqi yoʻq");
  await expect(page.getByRole("link", { name: "Foydalanuvchilar" })).toHaveCount(0);
  await click(page, page.getByRole("button", { name: /boshqa hisob/ }));
  await expect(page.getByRole("button", { name: "Kirish", exact: true })).toBeVisible();
});

test("language: the user menu changes it in place and saves it to the profile", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/courses?status=draft");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "uz");

  // Each language under its own name and marked with it; Uzbek is chosen.
  await click(page, accountMenu(page));
  const menu = page.getByRole("menu");
  const choice = (name: string) => menu.getByRole("menuitemradio", { name, exact: true });
  const radios = menu.getByRole("menuitemradio");
  await expect(radios).toHaveCount(3);
  for (const [i, name] of ["Oʻzbekcha", "Русский", "English"].entries())
    await expect(radios.nth(i)).toHaveAccessibleName(name);
  await expect(choice("Oʻzbekcha")).toHaveAttribute("aria-checked", "true");
  await expect(choice("Русский")).toHaveAttribute("lang", "ru");

  // The page changes language where it is: same address, no new document.
  await page.evaluate(() => Object.assign(window, { kept: true }));
  await click(page, choice("Русский"));
  await expect(html).toHaveAttribute("lang", "ru");
  await expect(page).toHaveURL("/courses?status=draft");
  expect(await page.evaluate(() => "kept" in window)).toBe(true);
  // Course titles are content in Uzbek, marked as such (WCAG 3.1.2).
  await expect(row(page).first().getByRole("link")).toHaveAttribute("lang", "uz");

  // The cookie keeps it for a year …
  const cookie = await localeCookie(page);
  expect(cookie?.value).toBe("ru");
  expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000 + 364 * 24 * 3600);
  // … and the profile decides while signed in: without the cookie the page stays Russian.
  await page.context().clearCookies({ name: "NEXT_LOCALE" });
  await page.reload();
  await expect(html).toHaveAttribute("lang", "ru");

  await click(page, accountMenu(page));
  await expect(choice("Русский")).toHaveAttribute("aria-checked", "true");
  await click(page, choice("Oʻzbekcha"));
  await expect(html).toHaveAttribute("lang", "uz");
  expect((await localeCookie(page))?.value).toBe("uz");
  errors.expectNone();
});

test("language: sign-in opens in it, and the profile's comes back after signing in", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const user = await open(page, "/");
  await click(page, accountMenu(page));
  await click(page, page.getByRole("menuitemradio", { name: "English", exact: true }));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await click(page, accountMenu(page));
  // Signing out is the menu's only plain item; its text is the chosen language's.
  await click(page, page.getByRole("menu").getByRole("menuitem"));
  await expect(page).toHaveURL("/signin");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  // Someone else used Russian on this browser: the sign-in page follows the cookie …
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ru", url: ADMIN_URL }]);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  // … and asks the identity server for its page in Russian.
  await signInAs(page, user);
  const authorize = page.waitForRequest((request) =>
    request.url().startsWith(`${API_URL}/realms/kubesec/protocol/openid-connect/auth?`),
  );
  await click(page, page.getByRole("main").getByRole("button"));
  expect(new URL((await authorize).url()).searchParams.get("ui_locales")).toBe("ru");

  // Signed in, the profile's language wins, and the cookie takes it.
  await page.waitForURL("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect((await localeCookie(page))?.value).toBe("en");
  errors.expectNone();
});

test("translations: the catalogues and the content counters, read-only", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/");
  const link = page.getByRole("link", { name: "Tarjimalar", exact: true });
  await click(page, link);
  await expect(page).toHaveURL("/translations");
  await expect(link).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tarjimalar");

  // The interface catalogues, counted at build time: Uzbek is the source, so it is complete.
  const ui = page.getByRole("table", { name: "Interfeys kataloglari boʻyicha tarjimalar" });
  await expect(ui.getByRole("columnheader")).toHaveText([
    "Katalog",
    "Oʻzbekcha",
    "Русский",
    "English",
  ]);
  await expect(ui.getByRole("columnheader", { name: "Русский" }).locator("[lang]")).toHaveAttribute(
    "lang",
    "ru",
  );
  for (const name of ["Sayt", "Admin panel"]) {
    const cells = ui.getByRole("row").filter({ hasText: name }).getByRole("cell");
    await expect(cells.nth(1)).toHaveText(/^(?<keys>[\d\s]+) \/ \k<keys>100%$/);
    await expect(cells.nth(2)).toHaveText(/^[\d\s]+ \/ [\d\s]+\d+%$/);
    await expect(cells.nth(2).getByRole("progressbar")).toHaveAccessibleName(`${name}: ruscha`);
  }

  // The content counters from the API, per language.
  const content = page.getByRole("table", { name: "Kontent turlari boʻyicha tarjimalar" });
  await expect(content.locator("tbody tr td:first-child")).toHaveText([
    "Kurslar",
    "Modullar",
    "Darslar",
    "Lab shablonlari",
  ]);
  const modules = content.getByRole("row").filter({ hasText: "Modullar" }).getByRole("cell");
  await expect(modules.nth(1)).toHaveText("12");
  await expect(modules.nth(2)).toHaveText("12 / 12 tekshirilgan100%Qoralama: 0 · Tarjima yoʻq: 0");
  await expect(modules.nth(3)).toHaveText("3 / 12 tekshirilgan25%Qoralama: 2 · Tarjima yoʻq: 7");
  await expect(modules.nth(3).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "25");
  const lessons = content.getByRole("row").filter({ hasText: "Darslar" }).getByRole("cell");
  await expect(lessons.nth(1)).toHaveText(/^1\s480$/);
  // Nothing on the page changes anything.
  await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("textbox")).toHaveCount(0);

  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  errors.expectNone();
});

test("users: filters, search, reset and blocking from the row menu", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/users");
  const filter = (name: string) =>
    page.getByRole("navigation", { name: /filtr/ }).getByRole("link", { name, exact: true });

  await click(page, filter("Bloklangan"));
  await expect(row(page)).toHaveCount(1);
  await expect(filter("Bloklangan")).toHaveAttribute("aria-current", "true");
  await click(page, filter("Pro"));
  await expect(row(page)).toHaveCount(2);
  await click(page, filter("Barchasi"));
  await expect(row(page)).toHaveCount(5);

  await click(page, page.getByRole("searchbox"));
  await page.keyboard.type("zzz");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=zzz/);
  await expect(row(page)).toHaveCount(0);
  await click(page, page.getByRole("link", { name: "Filtrlarni tozalash" }));
  await expect(row(page)).toHaveCount(5);

  await click(page, page.getByRole("button", { name: /^Amallar/ }).first());
  await click(page, page.getByRole("menuitem", { name: "Bloklash" }));
  await page.getByRole("dialog").getByRole("textbox").fill("sinov");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Bloklash" }));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row(page).first()).toContainText("Bloklangan");
  errors.expectNone();
});

test("users: create with a role, a refused e-mail, roles and the lesson override", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/users");
  await click(page, page.getByRole("link", { name: "+ Foydalanuvchi qoʻshish" }));
  await expect(page.locator("h1")).toHaveText("Yangi foydalanuvchi");
  await page.getByLabel("Email").fill("namuna1@example.test");
  await page.getByLabel("Ism", { exact: true }).fill("Yangi");
  await page.getByLabel("Familiya").fill("Ustoz");
  // The invitation's language: the page's by default, each name in its own language.
  // (Its name also holds the chosen option and the hint: the label wraps the select.)
  const language = page.getByRole("combobox", { name: /^Til\b/ });
  await expect(language).toHaveValue("uz");
  await expect(language.locator('option[lang="ru"]')).toHaveText("Русский");
  await language.selectOption("ru");
  await click(page, page.locator("label", { hasText: "Oʻqituvchi" }));
  await click(page, button(page, "Yaratish va taklif yuborish"));
  await expect(page.getByRole("main").getByRole("alert")).toContainText("e-mail address exists");
  // What was typed is still there.
  await expect(page.getByLabel("Familiya")).toHaveValue("Ustoz");
  await page.getByLabel("Email").fill("ustoz@example.test");
  await click(page, button(page, "Yaratish va taklif yuborish"));
  await expect(page).toHaveURL(/\/users\/[0-9a-f-]+\?invite=sent$/);
  await expect(page.locator("h1")).toHaveText("Yangi Ustoz");

  const role = (name: string) => page.getByRole("checkbox", { name });
  await expect(role("Oʻqituvchi")).toBeChecked();
  await click(page, page.locator("label", { hasText: "Lab operatori" }));
  await click(page, page.locator("label", { hasText: "Moderator" }));
  await click(page, button(page, "Rollarni saqlash"));
  // Saved: said so, and the boxes keep what was chosen.
  await expect(page.getByRole("status").filter({ hasText: "Saqlandi" })).toBeVisible();
  await expect(role("Moderator (forum va izohlarni yashiradi)")).toBeChecked();
  await page.reload();
  await expect(role("Lab operatori")).toBeChecked();
  await expect(role("Moderator (forum va izohlarni yashiradi)")).toBeChecked();

  await page.getByRole("combobox", { name: "Kurs" }).selectOption({ index: 1 });
  await click(page, button(page, "Darslarni koʻrsatish"));
  await expect(page).toHaveURL(/course=/);
  await click(page, button(page, "Bajarilgan deb belgilash"));
  const dialog = page.getByRole("dialog");
  // The reason is required: the dialog stays open without one.
  await click(page, dialog.getByRole("button", { name: "Bajarilgan deb belgilash" }));
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox").fill("sinov");
  await click(page, dialog.getByRole("button", { name: "Bajarilgan deb belgilash" }));
  await expect(page.getByText("Dars bajarilgan deb belgilandi")).toBeVisible();
  expect(errors.errors.filter((error) => !/status of 409/.test(error))).toEqual([]);
});

test("courses: from the list to a new course with a module and lessons", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/courses");
  await click(page, page.getByRole("link", { name: "+ Yangi kurs" }));
  await page.getByLabel("Nomi").fill("Sinov kursi");
  await page.getByLabel("Kod").fill("tst-1");
  await click(page, button(page, "Qoralama yaratish"));
  await expect(page.locator("h1")).toHaveText("Sinov kursi");
  await expect(page.getByLabel("Kod")).toHaveValue("TST-1");

  await click(page, button(page, "Nashr qilish"));
  await expect(page.getByRole("main").getByRole("alert")).toContainText("without lessons");

  await click(page, button(page, "+ Modul qoʻshish"));
  await page.getByRole("dialog").getByRole("textbox").fill("1-modul");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Qoʻshish" }));
  await click(page, page.getByRole("link", { name: "Dars qoʻshish: 1-modul" }));
  await page.getByLabel("Dars nomi").fill("Yangi dars");
  await page.getByLabel("Turi").selectOption("text");
  await click(page, button(page, "Yaratish"));
  await expect(page.locator("h1")).toHaveText("Yangi dars");

  // The lesson's text is written in blocks (step 21; the whole editor: content-lessons.spec.ts).
  await page.getByLabel("Sarlavha", { exact: true }).fill("Yangi dars");
  await click(page, button(page, "Blok qoʻshish"));
  const text = page.getByRole("textbox", { name: /^Matn/ });
  await click(page, text);
  await page.keyboard.type("kubectl");
  await page.keyboard.press("Control+A");
  await click(page, button(page, "Kod"));
  await expect(text).toHaveValue("`kubectl`");
  await click(page, button(page, "Qoralamani saqlash"));
  await expect(page.getByText("Qoralama saqlandi")).toBeVisible();
  await page.reload();
  await expect(text).toHaveValue("`kubectl`");

  await click(page, page.getByRole("link", { name: "← Sinov kursi" }));
  // The lesson editor has a "Nashr qilish" of its own: wait for the course page.
  await expect(page.getByRole("region", { name: "Kurs tuzilishi" })).toBeVisible();
  await click(page, button(page, "Nashr qilish"));
  await expect(page.getByText("Kurs talabalarga ochiq", { exact: false })).toBeVisible();
  expect(errors.errors.filter((error) => !/status of 422/.test(error))).toEqual([]);
});

test("courses: the order, names and deletion of modules and lessons", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, COURSE);
  const lessons = page
    .getByRole("region", { name: "Kurs tuzilishi" })
    .locator("a[href*='/lessons/0']");
  const menu = async (title: string, item: string) => {
    await click(page, button(page, `Amallar: ${title}`));
    await click(page, page.getByRole("menuitem", { name: item }));
  };
  await expect(lessons).toHaveCount(5);

  // Past the end of its module a lesson goes to the next one.
  await menu("Konteynerdan qochish misollari", "Pastga surish");
  const second = page.getByText("2. securityContext", { exact: true }).locator("../../..");
  await expect(second.locator("a[href*='/lessons/0']")).toHaveCount(3);
  await menu("3. Pod Security Admission", "Yuqoriga surish");
  await expect(lessons.nth(1)).toHaveText("Modul testi");

  // Nothing can be deleted while learners may be in the course.
  await click(page, button(page, "Amallar: Modul testi"));
  await expect(page.getByRole("menuitem", { name: "Oʻchirish" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await click(page, button(page, "Qoralamaga qaytarish"));
  await expect(page.getByText("Kurs faqat shu panelda", { exact: false })).toBeVisible();

  await menu("3. Pod Security Admission", "Nomini oʻzgartirish");
  await page.getByRole("dialog").getByRole("textbox").fill("2. PSA");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Saqlash" }));
  await expect(page.getByText("2. PSA", { exact: true })).toBeVisible();
  await menu("2. PSA", "Oʻchirish");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Oʻchirish" }));
  await expect(page.getByText("2. PSA", { exact: true })).toHaveCount(0);
  await expect(lessons).toHaveCount(4);
  errors.expectNone();
});

/** The structure's handles, top to bottom: modules with their lessons after them. */
const outline = (page: Page) =>
  page
    .getByRole("region", { name: "Kurs tuzilishi" })
    .getByRole("button", { name: /^Amallar: / })
    .evaluateAll((handles) =>
      handles.map((handle) => handle.getAttribute("aria-label")?.replace("Amallar: ", "")),
    );
const M1 = ["1. Kirish", "Pod hujum yuzasi", "Konteynerdan qochish misollari"];
const M2 = ["2. securityContext", "runAsNonRoot va runAsUser", "Lab 01: rootʼni taqiqlash"];
const M3 = ["3. Pod Security Admission", "Modul testi"];

test("courses: the handles drag lessons and modules; Alt+arrows move them and say where", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, COURSE);
  const handle = (title: string) => button(page, `Amallar: ${title}`);
  const said = page.getByRole("status").filter({ hasText: /-modul/ });
  expect(await outline(page)).toEqual([...M1, ...M2, ...M3]);

  // Pulled past the end of its module, the first lesson goes last in it (it stays in its module).
  await drag(page, handle("Pod hujum yuzasi"), 300);
  const m1 = ["1. Kirish", "Konteynerdan qochish misollari", "Pod hujum yuzasi"];
  await expect.poll(() => outline(page)).toEqual([...m1, ...M2, ...M3]);
  await expect(said).toHaveText("Pod hujum yuzasi: 1-modul, 2-dars");
  // The tallest module goes past the shortest one at the bottom.
  await drag(page, handle("1. Kirish"), 1000);
  await expect.poll(() => outline(page)).toEqual([...M2, ...M3, ...m1]);
  await expect(said).toHaveText("1. Kirish: 3-modul");
  // Esc while dragging puts it back.
  await drag(page, handle("2. securityContext"), 400, () => page.keyboard.press("Escape"));
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
  expect(await outline(page)).toEqual([...M2, ...M3, ...m1]);

  // The keyboard: Alt+↑ on the handle; the handle keeps the focus.
  await handle("1. Kirish").focus();
  await page.keyboard.press("Alt+ArrowUp");
  await expect.poll(() => outline(page)).toEqual([...M2, ...m1, ...M3]);
  await expect(said).toHaveText("1. Kirish: 2-modul");
  await expect(handle("1. Kirish")).toBeFocused();
  await page.keyboard.press("Alt+ArrowUp");
  await expect.poll(() => outline(page)).toEqual([...m1, ...M2, ...M3]);
  await expect(handle("1. Kirish")).toBeFocused();
  // A press that does not move still opens the menu.
  await click(page, handle("Modul testi"));
  await expect(page.getByRole("menuitem", { name: "Yuqoriga surish" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.waitForLoadState("networkidle");
  await page.reload();
  expect(await outline(page)).toEqual([...m1, ...M2, ...M3]);
  errors.expectNone();
});

test("forms: leaving with unsaved changes asks first; a save says so in place", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, COURSE);
  const name = page.getByRole("textbox", { name: "Nomi", exact: true });
  await click(page, name);
  await page.keyboard.press("End");
  await page.keyboard.type(" 2");
  const users = page.getByRole("link", { name: "Foydalanuvchilar" });
  const dialog = page.getByRole("dialog", { name: "Saqlanmagan oʻzgarishlar" });

  // Staying (the default): the dialog closes, the page and what was typed stay.
  await click(page, users);
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("hali saqlanmagan");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(users).toBeFocused();
  await expect(page).toHaveURL(COURSE);
  await expect(name).toHaveValue("Pod Security Standards 2");

  // Saved: no question any more.
  await click(page, button(page, "Saqlash"));
  await expect(page.getByRole("status").filter({ hasText: "Saqlandi" })).toHaveText("✓Saqlandi");
  await click(page, users);
  await expect(page).toHaveURL("/users");

  // Leaving without saving.
  await page.goBack();
  await click(page, name);
  await page.keyboard.type("!");
  await click(page, users);
  await click(page, dialog.getByRole("button", { name: "Saqlamasdan chiqish" }));
  await expect(page).toHaveURL("/users");
  await expect(dialog).toHaveCount(0);
  errors.expectNone();
});

/**
 * The browser's Back (-1) or Forward (+1) button, as page.goBack does it, without waiting for the
 * step: a step the page holds never comes.
 */
async function historyButton(page: Page, delta: -1 | 1) {
  const cdp = await page.context().newCDPSession(page);
  const { currentIndex, entries } = await cdp.send("Page.getNavigationHistory");
  const entry = entries[currentIndex + delta];
  if (!entry) throw new Error(`no history entry ${delta} from here`);
  await cdp.send("Page.navigateToHistoryEntry", { entryId: entry.id });
  await cdp.detach();
}

test("forms: Back, Forward and closing the tab ask first too when something is unsaved", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/courses");
  await click(page, page.getByRole("link", { name: "Pod Security Standards" }));
  await expect(page).toHaveURL(COURSE);
  const name = page.getByRole("textbox", { name: "Nomi", exact: true });
  const dialog = page.getByRole("dialog", { name: "Saqlanmagan oʻzgarishlar" });
  const edit = async (text: string) => {
    await click(page, name);
    await page.keyboard.press("End");
    await page.keyboard.type(text);
  };

  // Back: the editor stays, with what was typed; staying is the default.
  await edit(" 2");
  await historyButton(page, -1);
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(COURSE);
  await expect(dialog.getByRole("button", { name: "Bekor qilish" })).toBeFocused();
  // A click, not Esc: the browser lets a page hold Back again only after an action on it, and
  // Esc does not count as one (HTML, activation-triggering input events).
  await click(page, dialog.getByRole("button", { name: "Bekor qilish" }));
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(COURSE);
  await expect(name).toHaveValue("Pod Security Standards 2");
  // Back again, and leave: the list it came from.
  await historyButton(page, -1);
  await click(page, dialog.getByRole("button", { name: "Saqlamasdan chiqish" }));
  await expect(page).toHaveURL("/courses");
  await expect(page.locator("h1")).toHaveText("Kurslar");

  // Forward: to the editor (nothing typed there yet, so no question), on to the users, back to
  // the editor; something typed, then Forward asks.
  await page.goForward({ waitUntil: "commit" });
  await expect(page).toHaveURL(COURSE);
  await click(page, page.getByRole("link", { name: "Foydalanuvchilar" }));
  await expect(page).toHaveURL("/users");
  await page.goBack({ waitUntil: "commit" });
  await expect(page).toHaveURL(COURSE);
  await edit("!");
  await historyButton(page, 1);
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(COURSE);
  await click(page, dialog.getByRole("button", { name: "Saqlamasdan chiqish" }));
  await expect(page).toHaveURL("/users");

  // Closing the tab: the browser's own question; dismissed, the tab stays.
  await page.goBack({ waitUntil: "commit" });
  await expect(page).toHaveURL(COURSE);
  await edit("?");
  const asked = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const question = await asked;
  expect(question.type()).toBe("beforeunload");
  await question.dismiss();
  expect(page.isClosed()).toBe(false);
  await expect(name).toHaveValue(/\?$/);
  errors.expectNone();
});

test("tables: a row lights up under the pointer and while its menu is open; the header stays", async ({
  page,
}) => {
  const errors = watchErrors(page);
  // Low, so that the short list scrolls.
  await page.setViewportSize({ width: 1440, height: 240 });
  await open(page, "/users");
  const background = (target: Locator) =>
    target.evaluate((element) => getComputedStyle(element).backgroundColor);
  const token = (name: string) =>
    page.evaluate((name) => {
      const probe = document.body.appendChild(document.createElement("div"));
      probe.style.background = `var(--color-${name})`;
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    }, name);
  const first = row(page).first();
  const rest = await background(row(page).nth(1));

  await first.locator("td").nth(1).hover();
  await expect.poll(() => background(first)).toBe(await token("card"));
  expect(await background(row(page).nth(1))).toBe(rest);
  await click(page, first.getByRole("button", { name: /^Amallar/ }));
  await expect(page.getByRole("menu")).toBeVisible();
  await expect.poll(() => background(first)).toBe(await token("accent-soft"));
  await page.keyboard.press("Escape");

  // Scrolled past the top of the table, its header stays at the top of the window.
  const head = page.locator("thead th").first();
  expect(await head.evaluate((element) => getComputedStyle(element).position)).toBe("sticky");
  const table = page.getByRole("table");
  const top = await table.evaluate((element) => element.getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => scrollTo(0, y), top + 60);
  expect(await page.evaluate(() => scrollY)).toBe(top + 60);
  expect((await head.boundingBox())?.y).toBe(0);
  expect((await table.boundingBox())?.y).toBe(-60);
  errors.expectNone();
});

test("overlays: every menu and dialog gives the focus back when it closes", async ({ page }) => {
  const errors = watchErrors(page);
  const menu = page.getByRole("menu");
  const dialog = page.getByRole("dialog");

  // A user's row menu, and the dialog one of its items opens (back to the menu's button).
  await open(page, "/users");
  const actions = page.getByRole("button", { name: /^Amallar/ }).first();
  await roundTrip(page, actions, menu);
  await click(page, actions);
  await roundTrip(page, page.getByRole("menuitem", { name: "Bloklash" }), dialog, {
    back: actions,
  });
  // A confirmation on the user's page, closed by "Bekor qilish".
  await click(page, row(page).first().getByRole("link").first());
  await roundTrip(page, button(page, "Sessiyalarni tugatish"), dialog, {
    close: () => click(page, dialog.getByRole("button", { name: "Bekor qilish" })),
  });
  // The course editor: a dialog with its own button; a row menu and the rename dialog of it.
  await page.goto(COURSE);
  await roundTrip(page, button(page, "+ Modul qoʻshish"), dialog);
  const handle = button(page, "Amallar: Modul testi");
  await roundTrip(page, handle, menu);
  await click(page, button(page, "Amallar: 3. Pod Security Admission"));
  await roundTrip(page, page.getByRole("menuitem", { name: "Nomini oʻzgartirish" }), dialog, {
    back: button(page, "Amallar: 3. Pod Security Admission"),
  });
  // A lab session's stop dialog; a payment's refund dialog.
  await startLearnerLab();
  await page.goto("/labs");
  await roundTrip(page, page.getByRole("button", { name: /^Toʻxtatish:/ }).first(), dialog);
  await page.goto("/payments");
  await click(page, page.getByRole("link", { name: "Toʻlangan" }));
  await expect(row(page)).toHaveCount(1);
  await click(page, row(page).getByRole("link"));
  await roundTrip(page, button(page, "Pulni qaytarish"), dialog);
  // (The unsaved-changes question and the mobile drawer: see "forms: leaving…" and "390px".)
  errors.expectNone();
});

test("lessons: a quiz keeps its right answer when options and questions change", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, `${COURSE}/lessons/${id(0x7205)}`);
  const first = page.getByRole("group", { name: "1-savol" });
  await expect(first.getByRole("radio", { name: "2-variant toʻgʻri" })).toBeChecked();
  await click(page, first.getByRole("button", { name: "+ Variant" }));
  await first.getByRole("textbox", { name: "3-variant" }).fill("Bilmayman");
  await click(page, first.getByRole("button", { name: "1-variantni olib tashlash" }));
  await expect(first.getByRole("radio", { name: "1-variant toʻgʻri" })).toBeChecked();

  await click(page, button(page, "+ Yangi savol"));
  const second = page.getByRole("group", { name: "2-savol" });
  await second.getByLabel("Savol matni").fill("Ikkinchi?");
  await second.getByRole("textbox", { name: "1-variant" }).fill("A");
  await second.getByRole("textbox", { name: "2-variant" }).fill("B");
  await click(page, button(page, "Sozlamalarni saqlash"));
  // No right answer was chosen: the browser holds the form back.
  await expect(page.getByText("Saqlandi")).toHaveCount(0);
  await click(page, second.getByRole("radio", { name: "2-variant toʻgʻri" }));
  await click(page, second.getByRole("button", { name: "Amallar: 2-savol" }));
  await click(page, page.getByRole("menuitem", { name: "Yuqoriga surish" }));
  await click(page, button(page, "Sozlamalarni saqlash"));
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(first.getByLabel("Savol matni")).toHaveValue("Ikkinchi?");
  await expect(first.getByRole("radio", { name: "2-variant toʻgʻri" })).toBeChecked();
  errors.expectNone();
});

// ---- Labs (step 13) -----------------------------------------------------------------------------

/**
 * A learner starts a playground through the fixture API, as the web app would: the fixture reads
 * the caller from the token's `sub` only. Lab sessions are shared by all tests, so each test looks
 * for its own learner's.
 */
async function startLearnerLab(templateId = "k8s-playground") {
  const user = `aziza.${randomUUID().slice(0, 8)}@example.test`;
  const token = `e2e.${Buffer.from(JSON.stringify({ sub: user })).toString("base64url")}.e2e`;
  const answer = await fetch(`${API_URL}/api/v1/labs/sessions`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ templateId }),
  });
  expect(answer.status).toBe(200);
  const session = (await answer.json()) as Schemas["LabSession"];
  return { user, session, label: `${user} · ${session.title}` };
}

test("labs: pools, templates, sessions by state, the kill switch and the limits", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/labs");
  const main = page.getByRole("main");
  await expect(main.getByText("lab-k8s-01")).toBeVisible();
  await expect(main.getByRole("progressbar", { name: "lab-vm-01 yuklamasi" })).toBeVisible();
  const templates = page.getByRole("table", { name: "Lab shablonlari" });
  await expect(templates.getByRole("row", { name: /Privileged podni tuzating/ })).toContainText(
    "Faol",
  );
  await expect(templates.getByRole("row", { name: /NetworkPolicy default-deny/ })).toContainText(
    "Test qilinmoqda",
  );

  // The kill switch asks first; then the page says so and offers to open again.
  const killSwitch = page.getByRole("region", { name: "Yangi sessiyalar" });
  await expect(killSwitch).toContainText("Ochiq");
  await click(page, button(page, "Yangi sessiyalarni toʻxtatish"));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Yangi sessiyalarni toʻxtatasizmi?");
  await click(page, dialog.getByRole("button", { name: "Ha, toʻxtatish" }));
  await expect(killSwitch).toContainText("Toʻxtatilgan");
  await click(page, button(page, "Yangi sessiyalarni ochish"));
  await expect(killSwitch).toContainText("Ochiq");

  // The limits: the browser holds back a zero; a valid number is saved and stays.
  const limits = page.getByRole("region", { name: "Cheklovlar" });
  const queue = limits.getByLabel("Navbat uzunligi");
  await expect(queue).toHaveValue("20");
  await queue.fill("0");
  await click(page, limits.getByRole("button", { name: "Cheklovlarni saqlash" }));
  await expect(limits.getByText("Saqlandi")).toHaveCount(0);
  await queue.fill("25");
  await click(page, limits.getByRole("button", { name: "Cheklovlarni saqlash" }));
  await expect(limits.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Cheklovlar" }).getByLabel("Navbat uzunligi"),
  ).toHaveValue("25");
  errors.expectNone();
});

test("labs: an administrator stops a learner's session, asked first", async ({ page }) => {
  const errors = watchErrors(page);
  const { label } = await startLearnerLab();
  await open(page, "/labs");
  const stop = page.getByRole("button", { name: `Toʻxtatish: ${label}` });
  await expect(stop).toBeVisible();
  const byState = page.getByRole("region", { name: "Sessiyalar holati" });
  await expect(byState.getByText(/Tayyorlanmoqda|Faol/).first()).toBeVisible();

  await click(page, stop);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Sessiyani toʻxtatasizmi?");
  await click(page, dialog.getByRole("button", { name: "Bekor qilish" }));
  await expect(dialog).toHaveCount(0);
  await expect(stop).toBeFocused();
  await click(page, stop);
  await click(page, dialog.getByRole("button", { name: "Ha, toʻxtatish" }));
  await expect(stop).toHaveCount(0);

  // Every session, newest first: this one stays, stopped, with nothing left to stop.
  await click(page, page.getByRole("link", { name: "Barcha sessiyalar →" }));
  await expect(page).toHaveURL("/labs/sessions");
  const session = page.getByRole("row", {
    name: new RegExp(label.split(" · ")[0]!.replace(/\./g, "\\.")),
  });
  await expect(session).toContainText("Toʻxtatildi");
  await expect(session.getByRole("button")).toHaveCount(0);
  errors.expectNone();
});

test("lab templates: a new template, an error at its line, save, publish, a test run and a new version", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/labs");
  await click(page, page.getByRole("link", { name: "+ Yangi lab shabloni" }));
  await expect(page).toHaveURL("/labs/templates/new");
  const editor = page.getByRole("textbox", { name: "Shablon (YAML)" });
  const starter = await editor.inputValue();
  expect(starter).toContain("kind: k8s");

  // A wrong kind: the error names its line and column and takes the cursor there.
  await editor.fill(starter.replace("kind: k8s", "kind: windows"));
  await click(page, button(page, "Tekshirish"));
  await expect(page.getByText("1 ta xato topildi")).toBeVisible();
  const errorList = page.getByRole("list", { name: "Xatolar" });
  await expect(errorList).toContainText('"windows" is not one of');
  await expect(errorList).toContainText("/kind");
  await click(page, errorList.getByRole("button", { name: "5-qator, 7-ustun" }));
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((el: HTMLTextAreaElement) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    ),
  ).toBe("kind: windows");
  // Saving checks first and saves nothing invalid.
  await click(page, button(page, "Shablonni saqlash"));
  await expect(button(page, "Tekshirish")).toBeEnabled();
  await expect(page.getByText("1 ta xato topildi")).toBeVisible();
  await expect(page).toHaveURL("/labs/templates/new");

  await editor.fill(starter.replace("id: yangi-lab", "id: sinov-lab"));
  await click(page, button(page, "Tekshirish"));
  await expect(page.getByText("✓ YAML toʻgʻri · 1 ta obyekt")).toBeVisible();
  await click(page, button(page, "Shablonni saqlash"));
  await expect(page).toHaveURL("/labs/templates/sinov-lab");
  await expect(page.getByText("v1 · Qoralama")).toBeVisible();

  // Publishing asks first.
  await click(page, button(page, "Nashr qilish"));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Bu versiyani nashr qilasizmi?");
  await click(page, dialog.getByRole("button", { name: "Ha, nashr qilish" }));
  await expect(page.getByText("v1 · Faol")).toBeVisible();

  // A test run for this administrator.
  const test = page.getByRole("region", { name: "Sinov" });
  await expect(test).toContainText("Hali sinov oʻtkazilmagan");
  await click(page, test.getByRole("button", { name: "Sinov sessiyasini boshlash" }));
  await expect(test.getByText("Sinov sessiyasi boshlandi")).toBeVisible();
  await expect(test).toContainText("Oxirgi sinov: Tayyorlanmoqda");
  // One live session per person, test runs too: a second one is refused with its reason.
  await click(page, test.getByRole("button", { name: "Sinov sessiyasini boshlash" }));
  await expect(test.getByRole("alert")).toContainText(
    "Sizda faol lab sessiyasi bor. Test uchun avval uni yakunlang.",
  );

  // Saving again makes version 2, a draft; version 1 stays published and opens from the list.
  await page
    .getByRole("textbox", { name: "Shablon (YAML)" })
    .fill(
      starter
        .replace("id: yangi-lab", "id: sinov-lab")
        .replace('title: "Yangi lab"', 'title: "Sinov lab"'),
    );
  await click(page, button(page, "Yangi versiya sifatida saqlash"));
  await expect(page.getByText("v2 · Qoralama")).toBeVisible();
  const versions = page.getByRole("region", { name: "Versiyalar" });
  await click(page, versions.getByRole("link", { name: "v1 versiyasini ochish" }));
  await expect(page).toHaveURL("/labs/templates/sinov-lab?version=1");
  await expect(page.getByText("v1 · Faol")).toBeVisible();
  errors.expectNone();
});

test("lab templates: status moves follow the contract, a published version is replaced", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await open(page, "/labs/templates/netpol-default-deny");
  await expect(page.getByText("v1 · Test qilinmoqda")).toBeVisible();
  await click(page, button(page, "Qoralamaga qaytarish"));
  await expect(page.getByText("v1 · Qoralama")).toBeVisible();
  await click(page, button(page, "Nashr qilish"));
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Ha, nashr qilish" }));
  await expect(page.getByText("v1 · Faol")).toBeVisible();
  // From published only "disabled" is allowed.
  await expect(button(page, "Qoralamaga qaytarish")).toHaveCount(0);
  await click(page, button(page, "Oʻchirib qoʻyish"));
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Ha, oʻchirib qoʻyish" }));
  await expect(page.getByText("v1 · Oʻchirilgan")).toBeVisible();
  await expect(button(page, "Sinov sessiyasini boshlash")).toBeDisabled();

  // The seed lab: its older version was replaced when version 2 was published.
  await page.goto("/labs/templates/pss-fix-privileged");
  await expect(page.getByText("v2 · Faol")).toBeVisible();
  await expect(page.getByRole("region", { name: "Versiyalar" })).toContainText("Oʻchirilgan");
  errors.expectNone();
});

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

test.describe("labs at 1440 and 390", () => {
  for (const path of [
    "/labs",
    "/labs/sessions",
    "/labs/templates/new",
    "/labs/templates/pss-fix-privileged",
  ]) {
    test(`${path}: no axe violations, nothing sticks out sideways`, async ({ page }) => {
      const errors = watchErrors(page);
      await startLearnerLab();
      await open(page, "/");
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        expect((await page.goto(path))?.status()).toBe(200);
        await page.evaluate(() => document.fonts.ready);
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, `horizontal overflow at ${width}`).toBeLessThanOrEqual(width);
        await page.addScriptTag({ path: axePath });
        const violations = await page.evaluate(async () => {
          // @ts-expect-error axe is injected above
          const result = await window.axe.run(document, { resultTypes: ["violations"] });
          return (result.violations as { id: string; nodes: { target: string[] }[] }[]).map(
            (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
          );
        });
        expect(violations, `axe at ${width}`).toEqual([]);
      }
      errors.expectNone();
    });
  }

  test("a template id that cannot exist is the not-found page", async ({ page }) => {
    await open(page, "/");
    expect((await page.goto("/labs/templates/Not_A_Template"))?.status()).toBe(404);
    expect((await page.goto("/labs/templates/pss-fix-privileged?version=abc"))?.status()).toBe(404);
    expect((await page.goto("/labs/templates/no-such-template"))?.status()).toBe(404);
  });
});

test("content: write, schedule and publish an article", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/content");
  await click(page, page.getByRole("link", { name: "+ Yangi maqola" }));
  await expect(page).toHaveURL(/#editor$/);

  await page.getByLabel("Sarlavha", { exact: true }).fill("Sinov maqola");
  const text = page.getByRole("textbox", { name: "Matn" });
  await click(page, text);
  await page.keyboard.type("salom");
  await click(page, button(page, "H2"));
  await expect(text).toHaveValue("## salom");
  await click(page, button(page, "Qoralama sifatida saqlash"));
  await expect(page).toHaveURL(/edit=/);
  await expect(row(page).first()).toContainText("Qoralama");
  await expect(text).toHaveValue("## salom");

  await click(page, button(page, "Rejalashtirish"));
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Nashr vaqtini tanlang");
  await page.getByLabel("Nashr vaqti (Toshkent)").fill("2030-01-02T09:30");
  await click(page, button(page, "Rejalashtirish"));
  await expect(row(page).first()).toContainText("Rejalashtirilgan");
  await page.reload();
  await expect(page.getByLabel("Nashr vaqti (Toshkent)")).toHaveValue("2030-01-02T09:30");

  await click(page, button(page, "Nashr qilish"));
  await expect(row(page).first()).toContainText("Nashr qilingan");
  // Readers may have the link now.
  await expect(page.getByLabel("Havola nomi (slug)")).toBeDisabled();
  errors.expectNone();
});

test("exams: filter, settings, questions and publishing", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/exams");
  await click(page, page.getByRole("link", { name: "Qoralama" }));
  await expect(page).toHaveURL(/status=draft/);
  await expect(row(page)).toHaveCount(1);
  await click(page, page.getByRole("link", { name: "[IMTIHON]" }));

  await page.getByLabel("Vaqt chegarasi (daqiqa)").fill("45");
  await click(page, page.getByRole("button", { name: "Saqlash" }));
  await expect(page.getByText("Saqlandi")).toBeVisible();

  for (const n of [1, 2]) {
    await click(page, button(page, "+ Yangi savol"));
    const panel = page.getByRole("region", { name: `${n}-savol (yangi)` });
    await panel.getByLabel("Savol matni").fill(`Savol ${n}`);
    await panel.getByRole("textbox", { name: "1-variant" }).fill("Ha");
    await panel.getByRole("textbox", { name: "2-variant" }).fill("Yoʻq");
    await click(page, panel.getByRole("radio", { name: "1-variant toʻgʻri" }));
    await expect(panel.getByText("Toʻgʻri javob", { exact: true }).first()).toBeVisible();
    await click(page, panel.getByRole("button", { name: "Qoʻshish" }));
    await expect(page.getByRole("region", { name: `${n}-savol · bitta javobli` })).toBeVisible();
  }
  const first = page.getByRole("region", { name: "1-savol · bitta javobli" });
  await click(page, first.getByRole("button", { name: /^Amallar/ }));
  await click(page, page.getByRole("menuitem", { name: "Pastga surish" }));
  await expect(first.getByLabel("Savol matni")).toHaveValue("Savol 2");
  await click(page, first.getByRole("button", { name: /^Amallar/ }));
  await click(page, page.getByRole("menuitem", { name: "Oʻchirish" }));
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Oʻchirish" }));
  await expect(page.getByRole("region", { name: /^2-savol/ })).toHaveCount(0);

  await click(page, button(page, "Nashr qilish"));
  await expect(page.getByText("Nashr qilingan imtihonga", { exact: false })).toBeVisible();
  await expect(button(page, "+ Yangi savol")).toHaveCount(0);
  errors.expectNone();
});

test("payments: filter, details and a refund with a reason", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/payments");
  await click(page, page.getByRole("link", { name: "Toʻlangan" }));
  await expect(row(page)).toHaveCount(1);
  await click(page, row(page).getByRole("link"));
  // The provider refuses (the fixture's "Sinov: rad etish"): the reason is ours, in the page's
  // language, in the dialog and in the refunds table.
  await click(page, button(page, "Pulni qaytarish"));
  await page.getByRole("dialog").getByRole("textbox").fill("Sinov: rad etish");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Ha, qaytarish" }));
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "provayderdagi hisobda mablagʻ yetarli emas",
  );
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.getByRole("table", { name: "Qaytarishlar" })).toContainText(
    "Provayderdagi hisobda mablagʻ yetarli emas",
  );
  await click(page, button(page, "Pulni qaytarish"));
  await page.getByRole("dialog").getByRole("textbox").fill("Xato toʻlov");
  await click(page, page.getByRole("dialog").getByRole("button", { name: "Ha, qaytarish" }));
  await expect(page.getByRole("table", { name: "Qaytarishlar" })).toContainText("Xato toʻlov");
  await expect(button(page, "Pulni qaytarish")).toHaveCount(0);
  errors.expectNone();
});

test("export: the file appears by itself when it is ready", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/users?filter=blocked");
  await click(page, button(page, "Eksport (CSV)"));
  await expect(page).toHaveURL(/\/exports$/);
  const file = page.getByRole("link", { name: /Yuklab olish/ });
  await expect(file).toBeVisible({ timeout: 15_000 });
  const download = page.waitForEvent("download");
  await click(page, file);
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  errors.expectNone();
});

test("courses: the sidebar marks the current section, also on unknown pages", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/courses");
  await click(page, page.getByRole("link", { name: "Pod Security Standards" }));
  await expect(page).toHaveURL(COURSE);
  await expect(page.locator("h1")).toHaveText("Pod Security Standards");

  const live = page.getByRole("link", { name: "Jonli darslar" });
  await click(page, live);
  await expect(page).toHaveURL(/\/live$/);
  await expect(page.locator("h1")).toHaveText("Jonli darslar");
  await expect(live).toHaveAttribute("aria-current", "page");
  await page.goto("/live/yoq");
  await expect(page.locator("h1")).toContainText("topilmadi");
  await expect(live).toHaveAttribute("aria-current", "page");
  // Reduced motion: the illustration stands still.
  await expect.poll(() => moving(page)).toEqual([]);
  errors.expectNone();
});

test.describe("live lessons", () => {
  test("list: stats without a cost, filters, search, ending and cancelling", async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, "/live");
    await expect(page.getByRole("heading", { name: "Jonli darslar", level: 1 })).toBeVisible();
    await expect(page.getByText("BU OY JONLI DARSLAR")).toBeVisible();
    await expect(page.getByText("TOMOSHA DAQIQALARI")).toBeVisible();
    await expect(page.getByText("SAQLANGAN YOZUVLAR")).toBeVisible();
    // D-76: no price anywhere on the page.
    await expect(page.getByText(/XARAJAT|\$\d/)).toHaveCount(0);
    const all = await row(page).count();
    expect(all).toBeGreaterThan(5);

    await click(page, page.getByRole("link", { name: "Efirda" }));
    await expect(row(page)).toHaveCount(1);
    await expect(row(page).first()).toContainText("EFIRDA");
    await click(page, page.getByRole("link", { name: "Yozuvlar" }));
    await expect(row(page)).toHaveCount(1);
    await expect(row(page).first()).toContainText("Yozuv tayyor");
    await click(page, page.getByRole("link", { name: "Barchasi" }));
    await expect(page).toHaveURL(/\/live$/);
    await expect(row(page)).toHaveCount(all);

    await page.getByRole("searchbox", { name: "Dars yoki sinf qidirish" }).fill("trivy");
    await page.keyboard.press("Enter");
    await expect(row(page)).toHaveCount(1);
    await page.getByRole("searchbox", { name: "Dars yoki sinf qidirish" }).fill("");
    await page.keyboard.press("Enter");
    await expect(row(page)).toHaveCount(all);

    // End the lesson that is on air.
    await click(
      page,
      row(page).filter({ hasText: "EFIRDA" }).getByRole("button", { name: "Tugatish" }),
    );
    await click(page, page.getByRole("dialog").getByRole("button", { name: "Tugatish" }));
    await expect(row(page).filter({ hasText: "EFIRDA" })).toHaveCount(0);
    // Cancel a planned one.
    const planned = row(page).filter({ hasText: "Rejalashtirilgan" }).first();
    await click(page, planned.getByRole("button", { name: "Bekor qilish" }));
    await click(
      page,
      page.getByRole("dialog").getByRole("button", { name: "Bekor qilish" }).last(),
    );
    await expect(row(page).filter({ hasText: "Bekor qilindi" })).toHaveCount(1);
    errors.expectNone();
  });

  test("schedule a lesson", async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, "/live");
    const before = await row(page).count();
    await click(page, page.getByRole("button", { name: "Dars rejalashtirish" }));
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Dars nomi").fill("Yangi admin darsi");
    await dialog.getByLabel("Boshlanish vaqti").fill("2027-02-01T18:00");
    // Teachers come from the teacher role, a page at a time: not the blocked one, not learners.
    const teachers = dialog.getByRole("radiogroup", { name: "Oʻqituvchi" });
    await expect(teachers.getByRole("radio")).toHaveCount(3);
    await expect(teachers.getByText("Taklif yuborilgan")).toHaveCount(1);
    // A teacher is required: without one the form is not sent.
    await click(page, dialog.getByRole("button", { name: "Rejalashtirish" }));
    await expect(dialog).toBeVisible();
    const search = dialog.getByRole("searchbox", { name: "Ism yoki email boʻyicha qidirish" });
    await search.fill("namuna3");
    await expect(teachers.getByRole("radio")).toHaveCount(1);
    await click(page, teachers.getByRole("radio", { name: /namuna3@example\.test/ }));
    await search.fill("yoq");
    await expect(
      dialog.getByRole("status").filter({ hasText: "oʻqituvchi topilmadi" }),
    ).toBeVisible();
    // The chosen teacher stays while another search shows nobody.
    await expect(teachers.getByRole("radio", { checked: true })).toHaveCount(1);
    await click(page, dialog.getByRole("button", { name: "Rejalashtirish" }));
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(row(page)).toHaveCount(before + 1);
    await expect(page.getByText("Yangi admin darsi")).toBeVisible();
    errors.expectNone();
  });

  test("providers: the YouTube channel is connected through Google's round trip and disconnected", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await open(page, "/live");
    const panel = page.getByRole("region", { name: "Efir provayderi" });
    await expect(panel.getByText("Kanal ulanmagan")).toBeVisible();
    await expect(panel.getByText("Ulangan")).toBeVisible(); // BigBlueButton
    // The fixture's "Google" and core-api's callback send the admin straight back with the result.
    await click(page, panel.getByRole("button", { name: "YouTube kanalini ulash" }));
    await expect(panel.getByRole("status")).toHaveText("YouTube kanali ulandi.");
    // Shown once: the address loses the result.
    await expect(page).toHaveURL(/\/live$/);
    await expect(panel.getByText("Kanal ulangan")).toBeVisible();
    await expect(panel.getByText("KubeSec.uz")).toBeVisible();
    await click(page, panel.getByRole("button", { name: "Uzish" }));
    await click(page, page.getByRole("dialog").getByRole("button", { name: "Uzish" }));
    await expect(panel.getByText("Kanal ulanmagan")).toBeVisible();
    await expect(panel.getByRole("status")).toHaveCount(0);
    errors.expectNone();
  });

  test("the live page explains how Google's round trip ended", async ({ page }) => {
    const panel = page.getByRole("region", { name: "Efir provayderi" });
    const cases: [string, string][] = [
      ["youtube=denied", "Ruxsat berilmadi. Kanal ulanmadi."],
      ["youtube=expired", "Ulash havolasi eskirgan yoki allaqachon ishlatilgan. Qaytadan ulang."],
      ["youtube=refused&reason=no-channel", "Bu Google hisobida YouTube kanali yoʻq."],
      ["youtube=refused&reason=scope", "Google sahifasida YouTube ruxsati berilmadi."],
      ["youtube=refused&reason=fake-reason", "Kanalni ulab boʻlmadi."],
      ["youtube=unavailable", "Google bilan bogʻlanib boʻlmadi."],
    ];
    await open(page, "/live");
    for (const [query, text] of cases) {
      await page.goto(`/live?filter=scheduled&${query}`);
      await expect(panel.getByRole("alert")).toContainText(text);
      // The filter stays; the result leaves the address.
      await expect(page).toHaveURL(/\/live\?filter=scheduled$/);
    }
    await page.goto("/live?youtube=fake-outcome");
    await expect(panel.getByText("Kanal ulanmagan")).toBeVisible();
    await expect(panel.getByRole("alert")).toHaveCount(0);
  });
});

test.describe("390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mobile drawer navigates and closes", async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, "/");
    await click(page, page.getByRole("button", { name: "Menyuni ochish" }));
    await click(page, page.getByRole("dialog").getByRole("link", { name: "Toʻlovlar" }));
    await expect(page).toHaveURL(/\/payments$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText(/^Toʻlovlar/);
    errors.expectNone();
  });

  test("mobile drawer closes on Esc and gives focus back to the menu button", async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, "/");
    const menu = page.getByRole("button", { name: "Menyuni ochish" });
    await click(page, menu);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(menu).toBeFocused();
    errors.expectNone();
  });
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("courses: a dragged row is lifted, the others make room, moved rows slide", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await open(page, COURSE);
    const handle = (title: string) => button(page, `Amallar: ${title}`);
    const item = (title: string) => handle(title).locator("xpath=ancestor::*[@data-flip][1]");
    const style = (title: string, property: "transform" | "transition") =>
      item(title).evaluate((element, property) => element.style[property], property);

    // Held: the lesson is lifted and follows the pointer; the one it passed slides up.
    await drag(page, handle("Pod hujum yuzasi"), 60, async () => {
      await expect(item("Pod hujum yuzasi")).toHaveAttribute("data-dragging", "");
      expect(await style("Pod hujum yuzasi", "transform")).toMatch(/^translateY\(\d+(\.\d+)?px\)$/);
      expect(await style("Konteynerdan qochish misollari", "transform")).toMatch(
        /^translateY\(-\d+(\.\d+)?px\)$/,
      );
      expect(await style("Konteynerdan qochish misollari", "transition")).toContain("transform");
    });
    const m1 = ["1. Kirish", "Konteynerdan qochish misollari", "Pod hujum yuzasi"];
    await expect.poll(() => outline(page)).toEqual([...m1, ...M2, ...M3]);
    // Let go: nothing is left on the rows.
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    expect(await style("Pod hujum yuzasi", "transform")).toBe("");
    expect(await style("Konteynerdan qochish misollari", "transform")).toBe("");
    await expect.poll(() => moving(page)).toEqual([]);

    // Animations at a tenth of their speed, so they are still running when looked at.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await handle("2. securityContext").focus();
    await page.keyboard.press("Alt+ArrowUp");
    await expect.poll(() => outline(page)).toEqual([...M2, ...m1, ...M3]);
    // The two modules that changed places slide to them; nothing else moves.
    const sliding = await page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        if (animation instanceof CSSAnimation || animation instanceof CSSTransition) return [];
        if (!(target instanceof HTMLElement) || !target.dataset.flip) return [];
        return [target.querySelector("button")?.getAttribute("aria-label")];
      }),
    );
    expect(sliding).toEqual(["Amallar: 2. securityContext", "Amallar: 1. Kirish"]);
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    await expect.poll(() => moving(page)).toEqual([]);
    errors.expectNone();
  });

  test("unknown page: the terminal illustration floats once, then rests", async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, "/live/yoq");
    await expect(page.locator("main pre")).toContainText("NotFound");
    await expect.poll(() => moving(page)).toEqual([expect.stringMatching(/^ks-float on pre\./)]);
    await expect.poll(() => moving(page), { timeout: 8000 }).toEqual([]);
    errors.expectNone();
  });
});

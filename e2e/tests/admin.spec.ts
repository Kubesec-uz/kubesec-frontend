import { expect, test, type Page } from "@playwright/test";
import { click, signIn, watchErrors } from "./helpers";

/**
 * Key admin flows, clicked with the real mouse, against the fixture API (api/admin.ts). Every test
 * signs in as a new admin and changes only that admin's copy of the data.
 */
const open = (page: Page, to: string) => signIn(page, { app: "admin", to });
const id = (n: number) => `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`;
const COURSE = `/courses/${id(0x7102)}`;

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("main").getByRole("button", { name, exact: typeof name === "string" });
const row = (page: Page) => page.locator("tbody tr");

test("sign-in: back to the page that was asked for, and out again", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/users?filter=pro");
  await expect(page).toHaveURL("/signin?callbackUrl=%2Fusers%3Ffilter%3Dpro");
  await open(page, "/users?filter=pro");
  await expect(row(page)).toHaveCount(2);

  await click(page, page.getByRole("button", { name: "Chiqish" }));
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
  await click(page, button(page, "Rollarni saqlash"));
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(role("Lab operatori")).toBeChecked();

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

  const text = page.getByRole("textbox", { name: "Matn" });
  await click(page, text);
  await page.keyboard.type("kubectl");
  await page.keyboard.press("Control+A");
  await click(page, button(page, "Kod"));
  await expect(text).toHaveValue("`kubectl`");
  await click(page, button(page, "Eslatma"));
  await expect(text).toHaveValue("> `kubectl`");
  await click(page, page.getByRole("button", { name: "Saqlash" }));
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(text).toHaveValue("> `kubectl`");

  await click(page, page.getByRole("link", { name: "← Sinov kursi" }));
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
  await click(page, page.getByRole("button", { name: "Saqlash" }));
  // No right answer was chosen: the browser holds the form back.
  await expect(page.getByText("Saqlandi")).toHaveCount(0);
  await click(page, second.getByRole("radio", { name: "2-variant toʻgʻri" }));
  await click(page, second.getByRole("button", { name: "Amallar: 2-savol" }));
  await click(page, page.getByRole("menuitem", { name: "Yuqoriga surish" }));
  await click(page, page.getByRole("button", { name: "Saqlash" }));
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(first.getByLabel("Savol matni")).toHaveValue("Ikkinchi?");
  await expect(first.getByRole("radio", { name: "2-variant toʻgʻri" })).toBeChecked();
  errors.expectNone();
});

test("labs: stop-session dialog cancels and confirms (sample data)", async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, "/labs");
  const stops = page.getByRole("button", { name: /^Toʻxtatish:/ });
  const before = await stops.count();
  expect(before).toBeGreaterThan(0);

  await click(page, stops.first());
  await expect(page.getByRole("dialog")).toBeVisible();
  await click(page, page.getByRole("button", { name: "Bekor qilish" }));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(stops).toHaveCount(before);
  // Focus is back on the button that opened it; Esc closes it the same way.
  await expect(stops.first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(stops.first()).toBeFocused();

  await click(page, stops.first());
  await click(page, page.getByRole("button", { name: "Ha, toʻxtatish" }));
  await expect(stops).toHaveCount(before - 1);
  errors.expectNone();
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
  await expect(page.locator("h1")).toContainText("topilmadi");
  await expect(live).toHaveAttribute("aria-current", "page");
  errors.expectNone();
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

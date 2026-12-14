import { expect, test } from "@playwright/test";
import { click, watchErrors } from "./helpers";

/** Key admin flows, clicked with the real mouse. Mock data only: each test starts fresh. */

test("users: filters, search, reset and the row menu", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/users");
  const rows = page.locator("tbody tr");
  const blocked = page.getByRole("button", { name: "Bloklangan", exact: true });

  await click(page, blocked);
  await expect(rows).toHaveCount(1);
  await expect(blocked).toHaveAttribute("aria-pressed", "true");

  await click(page, page.getByRole("button", { name: "Pro", exact: true }));
  await expect(rows).toHaveCount(2);
  await click(page, page.getByRole("button", { name: "Barchasi" }));
  await expect(rows).toHaveCount(5);

  await click(page, page.getByRole("searchbox"));
  await page.keyboard.type("zzz");
  await expect(rows).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveCount(1);
  await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }));
  await expect(rows).toHaveCount(5);

  await click(page, page.getByRole("button", { name: /^Amallar/ }).first());
  await click(page, page.getByRole("menuitem", { name: "Bloklash" }));
  await expect(rows.first()).toContainText("Bloklangan");
  await click(page, blocked);
  await expect(rows).toHaveCount(2);
  errors.expectNone();
});

test("labs: stop-session dialog cancels and confirms", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/labs");
  const stops = page.getByRole("button", { name: /^Toʻxtatish:/ });
  const before = await stops.count();
  expect(before).toBeGreaterThan(0);

  await click(page, stops.first());
  await expect(page.getByRole("dialog")).toBeVisible();
  await click(page, page.getByRole("button", { name: "Bekor qilish" }));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(stops).toHaveCount(before);

  await click(page, stops.first());
  await click(page, page.getByRole("button", { name: "Ha, toʻxtatish" }));
  await expect(stops).toHaveCount(before - 1);
  errors.expectNone();
});

test("content: new-article anchor and the editor toolbar", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/content");
  await click(page, page.getByRole("link", { name: "+ Yangi maqola" }));
  await expect(page).toHaveURL(/#editor$/);

  const text = page.getByRole("textbox", { name: "Matn" });
  await click(page, text);
  await page.keyboard.type("salom");
  await page.keyboard.down("Shift");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.up("Shift");

  await click(page, page.getByRole("button", { name: "Qalin" }));
  await expect(text).toHaveValue("**salom**");
  await click(page, page.getByRole("button", { name: "H2" }));
  await expect(text).toHaveValue("## **salom**");
  await click(page, page.getByRole("button", { name: "Roʻyxat" }));
  await expect(text).toHaveValue(/^- ## /);
  errors.expectNone();
});

test("exams: list filter and the builder's correct-answer radio", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/exams");
  await click(page, page.getByRole("link", { name: "Qoralama" }));
  await expect(page).toHaveURL(/status=draft/);
  await expect(page.locator("tbody tr")).toHaveCount(1);

  await page.goto("/exams/pod-210-final");
  await click(page, page.getByText("restricted", { exact: true }));
  await expect(page.getByRole("radio", { name: /restricted/ })).toBeChecked();
  await expect(
    page.locator("label", { hasText: "restricted" }).getByText("Toʻgʻri javob"),
  ).toBeVisible();
  errors.expectNone();
});

test("settings: notification switch", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/settings");
  const smtp = page.getByRole("switch", { name: "Email (SMTP)" });
  await expect(smtp).toHaveAttribute("aria-checked", "false");
  await click(page, smtp);
  await expect(smtp).toHaveAttribute("aria-checked", "true");
  errors.expectNone();
});

test("courses: list opens the editor; sidebar marks the current section", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/courses");
  await click(page, page.getByRole("link", { name: "Pod Security Standards" }));
  await expect(page).toHaveURL(/\/courses\/pod-210$/);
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
    await page.goto("/");
    await click(page, page.getByRole("button", { name: "Menyuni ochish" }));
    await click(page, page.getByRole("dialog").getByRole("link", { name: "Toʻlovlar" }));
    await expect(page).toHaveURL(/\/payments$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText(/^Toʻlovlar/);
    errors.expectNone();
  });
});

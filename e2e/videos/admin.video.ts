import { expect } from "@playwright/test";
import { signIn } from "../tests/helpers.ts";
import { dragBy, hover, keep, pause, press, test, typeInto } from "./record.ts";

/** The admin's video, against the fixture API (the same servers as the browser suite). */

test("create a course with modules and lessons, reorder, publish", async ({ page }) => {
  await signIn(page, { app: "admin", to: "/courses" });
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  await pause(page, 1200);
  // Rows light up under the pointer.
  for (const row of await page.locator("tbody tr").all()) await hover(page, row, 350);

  await press(page, page.getByRole("link", { name: "+ Yangi kurs" }));
  await typeInto(page, page.getByLabel("Nomi"), "Tarmoq siyosatlari");
  await typeInto(page, page.getByLabel("Kod"), "net-1");
  await press(page, button("Qoralama yaratish"));
  await expect(page.locator("h1")).toHaveText("Tarmoq siyosatlari");
  await pause(page, 1200);

  // Publishing an empty course is refused, in place.
  await press(page, button("Nashr qilish"));
  await expect(main.getByRole("alert")).toBeVisible();
  await pause(page, 1800);

  for (const title of ["1. NetworkPolicy asoslari", "2. Egress qoidalari"]) {
    await press(page, button("+ Modul qoʻshish"));
    const dialog = page.getByRole("dialog");
    await pause(page, 600);
    await page.keyboard.type(title, { delay: 40 });
    await press(page, dialog.getByRole("button", { name: "Qoʻshish" }));
    await expect(dialog).toHaveCount(0);
    await pause(page, 900);
  }

  for (const [parent, lesson] of [
    ["1. NetworkPolicy asoslari", "Default deny"],
    ["2. Egress qoidalari", "DNS ruxsati"],
  ] as const) {
    await press(page, page.getByRole("link", { name: `Dars qoʻshish: ${parent}` }));
    await typeInto(page, page.getByLabel("Dars nomi"), lesson);
    await page.getByLabel("Turi").selectOption("text");
    await press(page, button("Yaratish"));
    await expect(page.locator("h1")).toHaveText(lesson);
    await typeInto(page, page.getByRole("textbox", { name: "Matn" }), "kubectl get networkpolicy");
    await press(page, page.getByRole("button", { name: "Saqlash" }));
    await expect(page.getByText("Saqlandi")).toBeVisible();
    await pause(page, 1500);
    await press(page, page.getByRole("link", { name: "← Tarmoq siyosatlari" }));
    await expect(page.locator("h1")).toHaveText("Tarmoq siyosatlari");
    await pause(page, 900);
  }

  // The second module dragged above the first by its handle; Alt+↓ puts it back.
  const handle = (title: string) => main.getByRole("button", { name: `Amallar: ${title}` });
  const first = (await handle("1. NetworkPolicy asoslari").boundingBox())!;
  const second = (await handle("2. Egress qoidalari").boundingBox())!;
  await dragBy(page, handle("2. Egress qoidalari"), first.y - second.y - 12);
  await pause(page, 1500);
  await handle("2. Egress qoidalari").focus();
  await page.keyboard.press("Alt+ArrowDown");
  await pause(page, 1500);

  await press(page, button("Nashr qilish"));
  await expect(page.getByText("Kurs talabalarga ochiq", { exact: false })).toBeVisible();
  await pause(page, 1800);

  // Leaving with an unsaved change asks first; staying keeps it.
  const name = page.getByRole("textbox", { name: "Nomi", exact: true });
  await press(page, name);
  await page.keyboard.press("End");
  await page.keyboard.type(" (yangi)", { delay: 45 });
  await press(page, page.getByRole("link", { name: "Foydalanuvchilar" }));
  await expect(page.getByRole("dialog", { name: "Saqlanmagan oʻzgarishlar" })).toBeVisible();
  await pause(page, 1800);
  await page.keyboard.press("Escape");
  await pause(page, 600);
  await press(page, button("Saqlash"));
  await expect(page.getByRole("status").filter({ hasText: "Saqlandi" })).toBeVisible();
  await pause(page, 2000);
  await keep(page, "admin-create-course");
});

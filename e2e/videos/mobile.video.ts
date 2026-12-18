import { keep, pause, press, test } from "./record.ts";

/** At 390 px (project web-390): dialogs are bottom sheets. Against the fixture servers. */

test("a dialog is a bottom sheet; the header menu opens", async ({ page }) => {
  await page.goto("/dev/states#overlays");
  await pause(page, 1200);
  const overlays = page.locator("#overlays");
  await press(page, overlays.getByRole("button", { name: "Labni toʻxtatish" }));
  await pause(page, 1500);
  await press(page, page.getByRole("dialog").getByRole("button", { name: "Bekor qilish" }));
  await pause(page, 900);
  await press(page, overlays.getByRole("button", { name: "Menyu (drawer)" }));
  await pause(page, 1300);
  await page.keyboard.press("Escape");
  await pause(page, 900);

  await page.goto("/");
  await pause(page, 1500);
  await press(page, page.getByRole("banner").getByRole("button", { name: "Amaliyot" }));
  await pause(page, 1500);
  await page.keyboard.press("Escape");
  await pause(page, 1200);
  await keep(page, "overlays-390");
});

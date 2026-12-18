import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { WEB } from "../stack/env.ts";
import { keep, pause, press, scrollDown, test, typeInto } from "./record.ts";

/**
 * Registering, on the running stack of ../kubesec-deploy: the real identity server with the
 * sign-in theme (the fixture API has no sign-in page).
 */

test("register, then the dashboard", async ({ page }) => {
  await page.goto(WEB);
  await pause(page, 2500);
  await press(page, page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }));
  await expect(page.getByRole("heading", { name: "Hisob yarating" })).toBeVisible();
  await pause(page, 1200);
  await typeInto(page, page.getByLabel("Ism familiya"), "Aziza Karimova");
  await typeInto(
    page,
    page.getByLabel("Email"),
    `aziza.${randomUUID().slice(0, 6)}@kubesec.example`,
  );
  await typeInto(
    page,
    page.getByLabel("Parol", { exact: true }),
    `Sinov-${randomUUID().slice(0, 8)}`,
  );
  await pause(page, 600);
  await press(page, page.getByRole("button", { name: "Roʻyxatdan oʻtish" }));
  await page.waitForURL(`${WEB}/learn`);
  await expect(page.getByRole("heading", { name: /Xush kelibsiz, Aziza/ })).toBeVisible();
  await pause(page, 3500);
  await scrollDown(page, { max: 900 });
  await pause(page, 1500);
  await keep(page, "register-dashboard");
});

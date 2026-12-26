import type { Locale } from "@kubesec/i18n";
import { expect, type Locator, type Page } from "@playwright/test";
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { API_URL } from "./env.ts";
import { signIn } from "./helpers.ts";

/**
 * What the specs of the teacher's area (step 21) share. The fixture (api/teach.ts) keeps a copy
 * per signed-in teacher, so every test starts from the seed.
 */

export const WEB = { uz: webUz, ru: webRu, en: webEn };

/** A message with its `{arguments}` filled in. */
export const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

/**
 * A field by the start of its label: the label wraps the control, so a hint, an error or a
 * select's options follow the name.
 */
export const field = (within: Locator | Page, label: string) =>
  within.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));

/** A new teacher on `to`; gives the account's name for `teachControl`. */
export const teacher = (page: Page, to: string, locale: Locale = "uz") =>
  signIn(page, { role: "teacher", to, locale });

/** What other people do to this teacher's texts and page (api/teach.ts `teachControl`). */
export async function teachControl(page: Page, user: string, body: Record<string, unknown>) {
  const answer = await page.request.post(`${API_URL}/e2e/teach?user=${encodeURIComponent(user)}`, {
    data: body,
  });
  expect(answer.ok()).toBe(true);
}

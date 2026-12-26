import { LOCALE_COOKIE, type Locale } from "@kubesec/i18n";
import { expect, type Locator, type Page } from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import { ADMIN_URL, API_URL } from "./env.ts";
import { click, setProfileLocale, signIn } from "./helpers.ts";

/**
 * What the specs of the lesson and docs editors (step 21) share: the admin's texts in the three
 * languages and the parts of the editor the tests use. The fixture (api/content.ts) keeps a copy
 * per signed-in administrator, so every test starts from the seed.
 */

export const ADMIN = { uz: adminUz, ru: adminRu, en: adminEn };

/** A message with its `{arguments}` filled in. */
export const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)(?:, number)?\}/g, (_, name: string) => String(values[name]));

/** A field by the start of its label (a hint or an error may follow it). */
export const field = (within: Locator, label: string) =>
  within.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));

/** A new administrator on `to`, with the panel in `ui`. */
export async function signInAs(page: Page, to: string, ui: Locale = "uz") {
  const user = await signIn(page, { app: "admin", to });
  if (ui !== "uz") {
    await setProfileLocale(page, user, ui);
    await page.context().addCookies([{ name: LOCALE_COOKIE, value: ui, url: ADMIN_URL }]);
    await page.goto(to);
  }
  return user;
}

/** As another editor would: saves (or deletes) the working copy behind the open form's back. */
export async function otherEditor(
  page: Page,
  user: string,
  text: { kind: "lessons" | "docs"; id: string; locale: Locale; action?: "save" | "discard" },
) {
  const answer = await page.request.post(
    `${API_URL}/e2e/content?user=${encodeURIComponent(user)}`,
    { data: text },
  );
  expect(answer.ok()).toBe(true);
}

/** The editor's texts in the admin's language, and the parts of the page the tests use. */
export function editor(page: Page, ui: Locale = "uz") {
  const p = ADMIN[ui].pages;
  const t = ADMIN[ui].contentEditor;
  const main = page.getByRole("main");
  /** The blocks of the text itself, without those inside a tab. */
  const blocks = main.locator("li[data-block]:not(li[data-block] li[data-block])");
  const bar = main.getByRole("region", { name: t.bar.label, exact: true });
  const dialog = page.getByRole("dialog");
  const confirm = async (action: string) => {
    await click(page, dialog.getByRole("button", { name: action, exact: true }));
    await expect(dialog).toHaveCount(0);
  };
  return {
    p,
    t,
    main,
    blocks,
    bar,
    dialog,
    confirm,
    /** Adds a block at the end of the text and gives its group. */
    async add(type: keyof typeof p.types) {
      const count = await blocks.count();
      await main.getByLabel(p.blocks.addType).last().selectOption(type);
      await click(page, main.getByRole("button", { name: p.blocks.add, exact: true }).last());
      await expect(blocks).toHaveCount(count + 1);
      const group = blocks.nth(count).getByRole("group").first();
      await expect(group).toHaveAccessibleName(
        fill(p.blocks.label, { n: count + 1, type: p.types[type] }),
      );
      return group;
    },
    /** The text's title: the first field of that name (in English a source has a "Title" too). */
    title: main.getByLabel(t.fields.title, { exact: true }).first(),
    button: (name: string) => bar.getByRole("button", { name, exact: true }),
    save: () => click(page, bar.getByRole("button", { name: t.bar.save, exact: true })),
    async publish() {
      await click(page, bar.getByRole("button", { name: t.bar.publish, exact: true }));
      await expect(dialog).toContainText(t.publishConfirm.title);
      await confirm(t.publishConfirm.action);
    },
    /** What the bar said after an action ("✓ Draft saved"). */
    said: (text: string) => bar.getByRole("status").filter({ hasText: text }),
    stale: main.getByTestId("stale-draft"),
    state: main.getByTestId("content-state"),
    language: (language: Locale) =>
      main.getByRole("navigation", { name: t.languages }).locator(`[data-language="${language}"]`),
    history: main.getByRole("table", { name: t.history.table }),
    preview: main.locator("section", {
      has: page.getByRole("heading", { name: p.preview.title, exact: true }),
    }),
  };
}

import { expect, type Page } from "@playwright/test";
import type adminUz from "../../apps/admin/messages/uz.json";
import type webUz from "../../apps/web/messages/uz.json";
import { click } from "./helpers.ts";

/**
 * The editor of visual lessons (`@kubesec/visual-editor`, step 21) as the tests see it. It is
 * one component in two places, the admin panel and the teacher's area, each with its own texts.
 */

/** The editor's texts: `visuals` of the admin app, `visualEditor` of the web app. */
export type VisualTexts = typeof adminUz.visuals | typeof webUz.visualEditor;

/** The parts of the editor page the tests use, with the editor's texts in the page's language. */
export function visualEditor<T extends VisualTexts>(page: Page, t: T) {
  const main = page.getByRole("main");
  const root = main.locator("[data-visual-editor]");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  return {
    t,
    main,
    root,
    button,
    field: (pointer: string) => root.locator(`[data-field="${pointer}"]`),
    node: (id: string) => root.locator(`[data-canvas] [data-node="${id}"]`),
    group: (id: string) => root.locator(`[data-canvas] [data-group="${id}"]`),
    link: (id: string) => root.locator(`[data-canvas] [data-link="${id}"]`),
    nodes: root.locator("[data-canvas] [data-node]"),
    links: root.locator("[data-canvas] [data-link]"),
    timeline: root.locator("[data-timeline] button"),
    stepForm: root.locator("[data-step-form]"),
    state: main.getByTestId("visual-state"),
    dirty: main.getByTestId("visual-dirty"),
    problems: root.locator("[data-problems] [data-problem]"),
    /** What the editor said after an action ("✓ Draft saved"). */
    said: root.locator("[data-toolbar] > [role=status]").first(),
    mode: (mode: keyof VisualTexts["scene"]["modes"]) =>
      click(page, root.getByText(t.scene.modes[mode], { exact: true })),
    language: (language: "uz" | "ru" | "en") => root.locator(`button[data-language="${language}"]`),
    /** Presses a button of the toolbar and waits until the editor has the answer. */
    async press(name: string) {
      await click(page, button(name));
      await expect(root).not.toHaveAttribute("data-busy");
    },
    async save() {
      await click(page, button(t.editor.saveDraft));
      await expect(root).not.toHaveAttribute("data-busy");
    },
    async confirm(what: "publishConfirm" | "discardConfirm") {
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(t.editor[what].title);
      await click(page, dialog.getByRole("button", { name: t.editor[what].action, exact: true }));
      await expect(dialog).toHaveCount(0);
    },
  };
}
export type VisualEditor = ReturnType<typeof visualEditor>;

/** Fills a step's required texts. */
export async function writeStep(e: VisualEditor, index: number, title: string) {
  await e.field(`/steps/${index}/title`).fill(title);
  await e.stepForm.locator("textarea").first().fill(`${title}: tushuntirish.`);
  await e.field(`/steps/${index}/description`).fill(`${title}: rasm tavsifi.`);
}

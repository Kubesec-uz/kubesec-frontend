import { LOCALE_COOKIE, locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Locator, type Page } from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import { VISUAL } from "../api/visual.ts";
import { ADMIN_URL, API_URL } from "./env.ts";
import {
  click,
  expectAccessible,
  middleOf,
  setProfileLocale,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * The editor of visual lessons (step 21) against the fixture API (api/visual.ts), which keeps a
 * copy of the visual lessons per signed-in person: each test signs a new administrator in.
 */

const ADMIN = { uz: adminUz, ru: adminRu, en: adminEn };
const LIST = "/content/visual";
const editorPath = (id: string) => `${LIST}/${id}`;

/** A message with its `{arguments}` filled in. */
const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

/** A new administrator in the admin app, which then speaks `ui`. */
async function open(page: Page, ui: Locale, to: string) {
  const user = await signIn(page, { app: "admin", to: LIST });
  await setProfileLocale(page, user, ui);
  await page.context().addCookies([{ name: LOCALE_COOKIE, value: ui, url: ADMIN_URL }]);
  await page.goto(to);
  return user;
}

/** The editor's texts in the admin's language, and the parts of the page the tests use. */
function editor(page: Page, ui: Locale) {
  const t = ADMIN[ui].visuals;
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
    mode: (mode: keyof typeof t.scene.modes) =>
      click(page, root.getByText(t.scene.modes[mode], { exact: true })),
    language: (language: Locale) => root.locator(`button[data-language="${language}"]`),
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
type Editor = ReturnType<typeof editor>;

/** Fills a step's required texts. */
async function writeStep(e: Editor, index: number, title: string) {
  await e.field(`/steps/${index}/title`).fill(title);
  await e.stepForm.locator("textarea").first().fill(`${title}: tushuntirish.`);
  await e.field(`/steps/${index}/description`).fill(`${title}: rasm tavsifi.`);
}

/** Drags a node with the real mouse to the middle of a cell of the canvas. */
async function dragTo(page: Page, e: Editor, node: Locator, x: number, y: number) {
  const from = await middleOf(node);
  const board = await e.root.locator("[data-canvas] > div").boundingBox();
  if (!board) throw new Error("no canvas");
  const CELL = 64;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(board.x + (x + 0.5) * CELL, board.y + (y + 0.5) * CELL, { steps: 10 });
  await page.mouse.up();
}

for (const ui of locales) {
  test(`${ui}: a new visual lesson is built with the keyboard and the pointer, and saved`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await open(page, ui, LIST);
    const e = editor(page, ui);
    const { t } = e;

    // The list: per-language marks and the state of each visual lesson; what waits for review.
    const rows = e.main.getByRole("row");
    const published = rows.filter({ hasText: "network-policy" });
    await expect(published.locator("[data-language][data-present=true]")).toHaveCount(3);
    await expect(published.locator("[data-state=published]")).toContainText(
      t.editor.state.published,
    );
    const draft = rows.filter({ hasText: "pod-xavfsizligi-kirish" });
    await expect(draft.locator("[data-language=uz]")).toHaveAttribute("data-present", "true");
    await expect(draft.locator("[data-language=en]")).toHaveAttribute("data-present", "false");
    await expect(draft.locator("[data-state=draft]")).toContainText(t.editor.state.draft);
    await expect(e.main.locator("[data-review] li")).toHaveCount(1);
    await expect(e.main.locator("[data-review]")).toContainText("Service'dan podgacha");

    // A slug that exists is refused; a new one opens the editor.
    const slug = e.main.locator('input[name="slug"]');
    await slug.fill("network-policy");
    await click(page, e.button(t.create.action));
    await expect(
      e.main.getByRole("alert").filter({ hasText: t.errors["slug-taken"] }),
    ).toBeVisible();
    await slug.fill("yangi-vizual-dars");
    await click(page, e.button(t.create.action));
    await page.waitForURL(/\/content\/visual\/[0-9a-f-]{36}$/);
    await expect(e.state).toHaveText(t.editor.state.missing);
    await expect(e.nodes).toHaveCount(0);

    await e.field("/title").fill("Yangi vizual dars");
    await e.field("/summary").fill("Ikki pod va ular orasidagi yoʻl.");

    // Nodes: added by kind, on the first free cells.
    await click(page, e.button(t.scene.addNode));
    await e.root.getByLabel(t.scene.nodeKind).selectOption("database");
    await click(page, e.button(t.scene.addNode));
    await expect(e.node("pod-1")).toHaveAttribute("data-x", "0");
    await expect(e.node("database-1")).toHaveAttribute("data-x", "1");

    // Keyboard: the arrows move the node that has the focus; a taken cell stops it.
    await e.node("database-1").focus();
    await page.keyboard.press("ArrowLeft");
    await expect(e.node("database-1")).toHaveAttribute("data-x", "1");
    await expect(e.root.locator("[data-said]")).toHaveText(
      fill(t.scene.said.blocked, { name: "database-1" }),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(e.node("database-1")).toHaveAttribute("data-x", "2");
    await expect(e.node("database-1")).toHaveAttribute("data-y", "2");
    await expect(e.node("database-1")).toBeFocused();
    await expect(e.root.locator("[data-said]")).toHaveText(
      fill(t.scene.said.moved, { name: "database-1", x: 3, y: 3 }),
    );

    // Pointer: a node is dragged to a cell.
    await dragTo(page, e, e.node("pod-1"), 4, 1);
    await expect(e.node("pod-1")).toHaveAttribute("data-x", "4");
    await expect(e.node("pod-1")).toHaveAttribute("data-y", "1");

    // The label of the chosen node, in the inspector.
    await e.field("/scene/nodes/0/label").fill("frontend");
    await expect(e.node("pod-1")).toContainText("frontend");

    // A link with the pointer: the first node pressed is its start, the second its end.
    await e.mode("link");
    await click(page, e.node("pod-1"));
    await click(page, e.node("database-1"));
    await expect(e.link("pod-1-database-1-1")).toHaveCount(1);
    // A link with the keyboard, the other way round: Enter on one node, then on the other.
    await e.node("database-1").focus();
    await page.keyboard.press("Enter");
    await e.node("pod-1").focus();
    await page.keyboard.press("Enter");
    await expect(e.link("database-1-pod-1-1")).toHaveCount(1);
    // The same link again is refused, from the list under the canvas too.
    await e.root.locator("[data-link-end=from]").selectOption("pod-1");
    await e.root.locator("[data-link-end=to]").selectOption("database-1");
    await click(page, e.button(t.scene.addLink));
    await expect(e.links).toHaveCount(2);
    await expect(e.root.locator("[data-said]")).toHaveText(t.scene.said.noLink);

    // A group: added, then resized with Shift + arrows and from its fields.
    await e.mode("arrange");
    await click(page, e.button(t.scene.addGroup));
    await e.group("namespace-1").focus();
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("ArrowDown");
    await expect(e.root.locator("[data-group-field=w]")).toHaveValue("3");
    await expect(e.root.locator("[data-group-field=y]")).toHaveValue("2");
    await e.root.locator("[data-group-field=h]").fill("3");
    await expect(e.root.locator("[data-group-field=h]")).toHaveValue("3");

    // Delete: a third node goes with the Delete key.
    await click(page, e.button(t.scene.addNode));
    await expect(e.nodes).toHaveCount(3);
    await e.node("database-2").focus();
    await page.keyboard.press("Delete");
    await expect(e.nodes).toHaveCount(2);

    // Steps: texts, a copy, the order, a deletion.
    await expect(e.timeline).toHaveCount(2);
    await writeStep(e, 0, "Birinchi qadam");
    await click(page, e.timeline.nth(1));
    await writeStep(e, 1, "Ikkinchi qadam");
    await click(page, e.button(t.steps.duplicate));
    await expect(e.timeline).toHaveCount(3);
    await expect(e.timeline.nth(2)).toHaveAttribute("aria-current", "step");
    await click(page, e.button(t.steps.earlier));
    await expect(e.timeline.nth(1)).toHaveAttribute("aria-current", "step");
    await click(page, e.button(t.steps.add));
    await expect(e.timeline).toHaveCount(4);
    await click(page, e.button(t.steps.remove));
    await expect(e.timeline).toHaveCount(3);

    // The states of a step: by a press in the canvas, and from the lists.
    await click(page, e.timeline.nth(0));
    await e.mode("states");
    await click(page, e.link("pod-1-database-1-1"));
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "ok");
    await click(page, e.node("pod-1"));
    await expect(e.node("pod-1")).toHaveAttribute("data-state", "highlight");
    await e.root.locator('[data-link-state="database-1-pod-1-1"]').selectOption("blocked");
    await expect(e.link("database-1-pod-1-1")).toHaveAttribute("data-state", "blocked");
    const wall = e.root.locator('input[data-wall="namespace-1"]');
    await click(page, wall);
    await expect(e.group("namespace-1")).toHaveAttribute("data-wall", "true");

    // Undo and redo: the keys from anywhere in the editor, and the buttons.
    await page.keyboard.press("Control+z");
    await expect(wall).not.toBeChecked();
    await page.keyboard.press("Control+Shift+z");
    await expect(wall).toBeChecked();
    await click(page, e.button(t.editor.undo));
    await click(page, e.button(t.editor.undo));
    await expect(e.link("database-1-pod-1-1")).toHaveAttribute("data-state", "hidden");
    await click(page, e.button(t.editor.redo));
    await click(page, e.button(t.editor.redo));
    await expect(e.link("database-1-pod-1-1")).toHaveAttribute("data-state", "blocked");
    await expect(wall).toBeChecked();

    // The preview is the readers' player, on the chosen step.
    const preview = e.root.locator("[data-preview] [data-visual-player]");
    await expect(preview.locator("[data-step-panel]")).toContainText("Birinchi qadam");
    await expect(preview.locator("svg[role=img] [data-link][data-state=blocked]")).toHaveCount(1);
    await expect(preview.locator("svg[role=img] [data-wall][data-shown=true]")).toHaveCount(1);

    // Saved: the state is a draft, and a reload shows the same document.
    await expect(e.dirty).toBeVisible();
    await e.save();
    await expect(e.said).toContainText(t.editor.saved);
    await expect(e.state).toHaveText(t.editor.state.draft);
    await expect(e.dirty).toHaveCount(0);
    await page.reload();
    await expect(e.field("/title")).toHaveValue("Yangi vizual dars");
    await expect(e.nodes).toHaveCount(2);
    await expect(e.links).toHaveCount(2);
    await expect(e.timeline).toHaveCount(3);
    await expect(e.node("pod-1")).toHaveAttribute("data-x", "4");
    errors.expectNone();
  });

  test(`${ui}: the API's problems are shown at their fields, and the way to review and publishing`, async ({
    page,
  }) => {
    await open(page, ui, editorPath(VISUAL.draft));
    const e = editor(page, ui);
    const { t } = e;
    await expect(e.state).toHaveText(t.editor.state.draft);

    // A step without its title: "Check" lists the problem and marks the field.
    await e.field("/steps/0/title").fill("");
    await e.press(t.editor.validate);
    await expect(e.problems).toHaveCount(1);
    await expect(e.problems.first()).toHaveAttribute("data-problem", "/steps/0/title/uz");
    const label = e.root.locator('label:has([data-field="/steps/0/title"])');
    await expect(label).toHaveAttribute("data-invalid", "true");
    await expect(label.getByRole("alert")).not.toBeEmpty();
    await expect(e.timeline.nth(0)).toHaveAttribute("data-broken", "true");
    // The problem's line leads to its field, from another step too.
    await click(page, e.timeline.nth(2));
    await click(page, e.problems.first());
    await expect(e.field("/steps/0/title")).toBeFocused();
    // Saving is refused for the same reason, and nothing is saved.
    await e.save();
    await expect(e.problems).toHaveCount(1);
    await expect(e.dirty).toBeVisible();
    await e.field("/steps/0/title").fill("Pod nima");
    // A lab that does not exist is found when the lesson is sent to review.
    await e.field("/labTemplate").fill("no-such-lab");
    await e.press(t.editor.submit);
    await expect(e.problems).toHaveCount(1);
    await expect(e.problems.first()).toHaveAttribute("data-problem", "/labTemplate");
    await expect(e.state).toHaveText(t.editor.state.draft);
    await e.field("/labTemplate").fill("");

    // Sent to review, returned with a note, sent again.
    await e.press(t.editor.submit);
    await expect(e.said).toContainText(t.editor.submitted);
    await expect(e.state).toHaveText(t.editor.state.submitted);
    await expect(e.problems).toHaveCount(0);
    await click(page, e.button(t.editor.return));
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox").fill("Ikkinchi qadamni soddalashtiring.");
    await click(
      page,
      dialog.getByRole("button", { name: t.editor.returnConfirm.action, exact: true }),
    );
    await expect(dialog).toHaveCount(0);
    await expect(e.state).toHaveText(t.editor.state.draft);
    await expect(e.root.getByRole("note")).toContainText("Ikkinchi qadamni soddalashtiring.");
    await e.press(t.editor.submit);
    await expect(e.state).toHaveText(t.editor.state.submitted);

    // Published after a question; the history has version 1.
    await click(page, e.button(t.editor.publish));
    await e.confirm("publishConfirm");
    await expect(e.said).toContainText(t.editor.published);
    await expect(e.state).toHaveText(t.editor.state.published);
    const history = e.main.getByRole("table");
    await expect(history.getByRole("row")).toHaveCount(2);
    await expect(history).toContainText(fill(t.history.revision, { number: 1 }));

    // A new draft over it; version 1 can be looked at and restored.
    await e.field("/title").fill("Boshqa sarlavha");
    await e.save();
    await expect(e.state).toHaveText(t.editor.state.draft);
    await click(page, history.getByRole("link", { name: fill(t.history.viewName, { number: 1 }) }));
    const revision = e.main.locator("[data-revision] [data-visual-player]");
    await expect(revision).toBeVisible();
    await click(
      page,
      history.getByRole("button", { name: fill(t.history.restoreName, { number: 1 }) }),
    );
    const restore = page.getByRole("dialog");
    await click(
      page,
      restore.getByRole("button", { name: t.history.restoreConfirm.action, exact: true }),
    );
    await expect(restore).toHaveCount(0);
    await expect(e.said).toContainText(fill(t.editor.restored, { number: 1 }));
    await expect(e.field("/title")).toHaveValue("Pod xavfsizligi: kirish");
    await expect(e.state).toHaveText(t.editor.state.draft);
    await expect(revision).toHaveCount(0);

    // The draft is thrown away after a question: what is published stays.
    await click(page, e.button(t.editor.discard));
    await e.confirm("discardConfirm");
    await expect(e.said).toContainText(t.editor.discarded);
    await expect(e.state).toHaveText(t.editor.state.published);
  });
}

test("the language tabs say what a translation lacks, and the fields say where", async ({
  page,
}) => {
  await open(page, "en", editorPath(VISUAL.draft));
  const e = editor(page, "en");
  const { t } = e;
  await expect(e.language("uz")).toContainText(t.editor.complete);
  await expect(e.language("ru").locator("[data-missing-count]")).toHaveAttribute(
    "data-missing-count",
    "1",
  );
  const english = Number(
    await e.language("en").locator("[data-missing-count]").getAttribute("data-missing-count"),
  );
  expect(english).toBeGreaterThan(3);

  await click(page, e.language("ru"));
  await expect(e.language("ru")).toHaveAttribute("aria-pressed", "true");
  await expect(e.root.locator("[data-missing]")).toHaveCount(0);
  await click(page, e.timeline.nth(1));
  await expect(e.root.locator("[data-missing]")).toHaveCount(1);
  await expect(e.root.locator('[data-missing="/steps/1/title"]')).toHaveText(t.editor.missing);
  await expect(e.field("/steps/1/title")).toHaveAttribute("lang", "ru");
  await expect(e.field("/steps/1/title")).toHaveValue("");
  // Written: the mark and the count go, before anything is saved.
  await e.field("/steps/1/title").fill("Второй шаг");
  await expect(e.root.locator("[data-missing]")).toHaveCount(0);
  await expect(e.language("ru")).toContainText(t.editor.complete);
  // The preview in a language shows what is not translated in Uzbek.
  await click(page, e.language("uz"));
  await click(page, e.timeline.nth(2));
  const uzbek = await e.field("/steps/2/title").inputValue();
  expect(uzbek).not.toBe("");
  await click(page, e.language("en"));
  await expect(e.field("/steps/2/title")).toHaveValue("");
  await expect(e.root.locator("[data-preview] [data-step-panel]")).toContainText(uzbek);
  // What is shown in Uzbek says so (WCAG 3.1.2); what is translated is English.
  const panel = e.root.locator("[data-preview] [data-step-panel]");
  await expect(panel.getByRole("heading")).toHaveAttribute("lang", "uz");
  await click(page, e.timeline.nth(0));
  await expect(panel.getByRole("heading")).toHaveAttribute("lang", "en");
});

test("the review queue of texts also lists the visual lessons that wait", async ({ page }) => {
  await open(page, "en", "/content/review");
  const e = editor(page, "en");
  const waiting = e.main.locator("[data-visual-review] li");
  await expect(waiting).toHaveCount(1);
  await expect(waiting).toContainText(e.t.review.first);
  await click(page, waiting.getByRole("link", { name: "Service'dan podgacha" }));
  await page.waitForURL(editorPath(VISUAL.submitted));
  await expect(e.state).toHaveText(e.t.editor.state.submitted);
});

test("a draft somebody else saved in between is not overwritten without a question", async ({
  page,
}) => {
  const user = await open(page, "en", editorPath(VISUAL.draft));
  const e = editor(page, "en");
  const { t } = e;
  const another = (title: string) =>
    page.request.post(`${API_URL}/e2e/visual?user=${encodeURIComponent(user)}`, {
      data: { touch: VISUAL.draft, title },
    });

  await e.field("/title").fill("Mening sarlavham");
  expect((await another("Boshqa odamning sarlavhasi")).ok()).toBe(true);
  await e.save();
  const stale = e.root.locator("[data-stale]");
  await expect(stale).toContainText(t.editor.stale.text);
  await expect(e.dirty).toBeVisible();
  // Their copy replaces the form.
  await click(page, stale.getByRole("button", { name: t.editor.stale.theirs, exact: true }));
  await expect(e.field("/title")).toHaveValue("Boshqa odamning sarlavhasi");
  await expect(stale).toHaveCount(0);
  await expect(e.dirty).toHaveCount(0);

  // Again, and this time the form is saved over theirs.
  await e.field("/title").fill("Mening sarlavham");
  expect((await another("Yana boshqa")).ok()).toBe(true);
  await e.save();
  await click(page, stale.getByRole("button", { name: t.editor.stale.mine, exact: true }));
  await expect(e.said).toContainText(t.editor.saved);
  await expect(stale).toHaveCount(0);
  await page.reload();
  await expect(e.field("/title")).toHaveValue("Mening sarlavham");
});

test("a visual lesson is exported as YAML and JSON, and a file is imported as a draft", async ({
  page,
}) => {
  await open(page, "en", editorPath(VISUAL.networkPolicy));
  const e = editor(page, "en");
  const { t } = e;
  await e.press(t.editor.exportYaml);
  const yaml = e.root.locator("[data-export=yaml]");
  await expect(yaml).toHaveValue(/^slug: network-policy\n/);
  await expect(e.root.getByRole("link", { name: t.editor.export.download })).toHaveAttribute(
    "download",
    "network-policy.yaml",
  );
  await e.press(t.editor.exportJson);
  const file = JSON.parse(await e.root.locator("[data-export=json]").inputValue()) as {
    slug: string;
    data: { steps: unknown[] };
  };
  expect(file.slug).toBe("network-policy");
  expect(file.data.steps).toHaveLength(6);

  // The same document under another slug: a new visual lesson with a draft, nothing published.
  await page.goto(LIST);
  const source = e.main.getByLabel(t.import.source);
  await source.fill("slug: [not a file");
  await click(page, e.button(t.import.action));
  await expect(e.main.locator("#visual-import").locator("..").getByRole("alert")).toBeVisible();
  await source.fill(JSON.stringify({ ...file, slug: "import-qilingan" }));
  await click(page, e.button(t.import.action));
  await page.waitForURL(/\/content\/visual\/[0-9a-f-]{36}$/);
  await expect(e.state).toHaveText(t.editor.state.draft);
  await expect(e.timeline).toHaveCount(6);
  await expect(e.nodes).toHaveCount(5);
  await expect(e.main.getByRole("heading", { level: 1 })).toContainText("NetworkPolicy");
});

for (const width of [1440, 390]) {
  test(`${width} px: the list and the editor have no axe violations and do not overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "uz", LIST);
    const e = editor(page, "uz");
    await expect(e.main.getByRole("table")).toBeVisible();
    await expectAccessible(page, width);

    await page.goto(editorPath(VISUAL.networkPolicy));
    await expect(e.nodes).toHaveCount(5);
    await expectAccessible(page, width);
    // Every mode of the canvas, with something chosen, and a problem list.
    await click(page, e.node("frontend"));
    await e.mode("states");
    await e.field("/title").fill("");
    await e.press(e.t.editor.validate);
    await expect(e.problems).toHaveCount(1);
    await expectAccessible(page, width);
    if (width === 390) {
      // The canvas is wider than the screen and scrolls inside its own box.
      const canvas = e.root.locator("[data-canvas]");
      const sizes = await canvas.evaluate((el) => [el.scrollWidth, el.clientWidth]);
      expect(sizes[0]).toBeGreaterThan(sizes[1]!);
      expect(sizes[1]).toBeLessThanOrEqual(390);
    }
  });
}

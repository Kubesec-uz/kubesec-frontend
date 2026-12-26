import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page, type Response } from "@playwright/test";
import { TEACH } from "../api/teach.ts";
import { VISUAL, VISUAL_COURSE, VISUAL_LESSON } from "../api/visual.ts";
import { API_URL } from "./env.ts";
import { click, expectAccessible, localized, signIn, watchErrors } from "./helpers.ts";
import { fill, teacher, WEB } from "./teach.ts";

/**
 * A teacher's own visual lessons (step 21, D-19.85): the shared editor of
 * `@kubesec/visual-editor` inside `/teach`, over the teacher's API routes (api/visual.ts keeps a
 * list per signed-in person). A teacher builds, saves, checks and sends to review; publishing,
 * returning and importing are not there at all.
 */

const LIST = "/teach/content";
const NEW = "/teach/content/visual/new";
const editorPath = (id: string) => `/teach/content/visual/${id}`;
const uz = WEB.uz;

/** The editor's texts in the page's language, and the parts of the page the tests use. */
function editor(page: Page, ui: Locale = "uz") {
  const t = WEB[ui].visualEditor;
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
    /** Presses a button of the toolbar and waits until the editor has the answer. */
    async press(name: string) {
      await click(page, button(name));
      await expect(root).not.toHaveAttribute("data-busy");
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

/** Staff's controls: none of them may be on a teacher's page. */
async function expectNoStaffControls(e: Editor) {
  for (const name of [e.t.editor.publish, e.t.editor.return]) {
    await expect(e.main.getByRole("button", { name, exact: true })).toHaveCount(0);
  }
  await expect(e.main.locator("#visual-import, #visual-import-title")).toHaveCount(0);
  await expect(e.main.locator('input[type="file"]')).toHaveCount(0);
}

for (const ui of locales) {
  test(`${ui}: a teacher makes a visual lesson, builds it, undoes, saves and finds it again`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await teacher(page, LIST, ui);
    const e = editor(page, ui);
    const { t } = e;
    const visual = WEB[ui].teach.content.visual;

    // The way in: the button under the list of my visual lessons.
    await expect(e.main.getByTestId("visual-editor-slot")).toHaveCount(0);
    await click(page, e.main.getByRole("link", { name: visual.create, exact: true }));
    await page.waitForURL((url) => url.pathname === localized(NEW, ui));
    await expectNoStaffControls(e);
    await expectAccessible(page, 1440);

    // A slug that exists is refused; a new one opens the editor.
    const slug = e.main.locator('input[name="slug"]');
    await slug.fill("network-policy");
    await click(page, e.button(t.create.action));
    await expect(
      e.main.getByRole("alert").filter({ hasText: t.errors["slug-taken"] }),
    ).toBeVisible();
    await slug.fill("mening-vizual-darsim");
    await click(page, e.button(t.create.action));
    await page.waitForURL(/\/teach\/content\/visual\/[0-9a-f-]{36}$/);
    await expect(page.locator("html")).toHaveAttribute("lang", ui);
    await expect(e.state).toHaveText(t.editor.state.missing);
    await expect(e.nodes).toHaveCount(0);
    await expectNoStaffControls(e);

    await e.field("/title").fill("Mening vizual darsim");
    await e.field("/summary").fill("Ikki pod va ular orasidagi yoʻl.");
    await click(page, e.button(t.scene.addNode));
    await e.root.getByLabel(t.scene.nodeKind).selectOption("database");
    await click(page, e.button(t.scene.addNode));
    await expect(e.nodes).toHaveCount(2);
    // The keyboard moves the node that has the focus.
    await e.node("database-1").focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(e.node("database-1")).toHaveAttribute("data-x", "3");
    await expect(e.node("database-1")).toHaveAttribute("data-y", "2");
    await e.mode("link");
    await click(page, e.node("pod-1"));
    await click(page, e.node("database-1"));
    await expect(e.link("pod-1-database-1-1")).toHaveCount(1);

    await expect(e.timeline).toHaveCount(2);
    await writeStep(e, 0, "Birinchi qadam");
    await click(page, e.timeline.nth(1));
    await writeStep(e, 1, "Ikkinchi qadam");
    await click(page, e.timeline.nth(0));
    await e.mode("states");
    await click(page, e.link("pod-1-database-1-1"));
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "ok");

    // Undo and redo: the keys from anywhere in the editor, and the buttons.
    await page.keyboard.press("Control+z");
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "hidden");
    await page.keyboard.press("Control+Shift+z");
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "ok");
    await click(page, e.button(t.editor.undo));
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "hidden");
    await click(page, e.button(t.editor.redo));
    await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "ok");

    // The preview is the readers' player.
    const preview = e.root.locator("[data-preview] [data-visual-player]");
    await expect(preview.locator("[data-step-panel]")).toContainText("Birinchi qadam");

    await expect(e.dirty).toBeVisible();
    await e.press(t.editor.saveDraft);
    await expect(e.said).toContainText(t.editor.saved);
    await expect(e.state).toHaveText(t.editor.state.draft);
    await expect(e.dirty).toHaveCount(0);
    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Stored: the page opened again shows the same document.
    await page.reload();
    await expect(e.field("/title")).toHaveValue("Mening vizual darsim");
    await expect(e.nodes).toHaveCount(2);
    await expect(e.links).toHaveCount(1);
    await expect(e.node("database-1")).toHaveAttribute("data-y", "2");
    // The step's state of the link, as the reader's picture draws it.
    await expect(preview.locator("svg[role=img] [data-link][data-state=ok]")).toHaveCount(1);

    // It is in my list and among my drafts, and both open it.
    const address = new URL(page.url()).pathname;
    await page.goto(localized(LIST, ui));
    const row = page.getByRole("main").getByRole("row").filter({ hasText: "mening-vizual-darsim" });
    await expect(row).toContainText(WEB[ui].teach.state.draft);
    await expect(row.getByRole("link", { name: "Mening vizual darsim" })).toHaveAttribute(
      "href",
      address,
    );
    await page.goto(localized("/teach", ui));
    await expect(
      page.getByTestId("teach-draft").getByRole("link", { name: "Mening vizual darsim" }),
    ).toHaveAttribute("href", address);
    errors.expectNone();
  });
}

test("the API's problems are shown at their fields; sent to review, the copy is closed", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await teacher(page, editorPath(VISUAL.draft));
  const e = editor(page);
  const { t } = e;
  await expect(e.state).toHaveText(t.editor.state.draft);
  await expectNoStaffControls(e);

  // A step without its title: "Check" lists the problem and marks the field.
  await e.field("/steps/0/title").fill("");
  await e.press(t.editor.validate);
  await expect(e.problems).toHaveCount(1);
  await expect(e.problems.first()).toHaveAttribute("data-problem", "/steps/0/title/uz");
  const label = e.root.locator('label:has([data-field="/steps/0/title"])');
  await expect(label).toHaveAttribute("data-invalid", "true");
  await expect(label.getByRole("alert")).not.toBeEmpty();
  // Saving is refused for the same reason, and nothing is saved.
  await e.press(t.editor.saveDraft);
  await expect(e.problems).toHaveCount(1);
  await expect(e.dirty).toBeVisible();
  await e.field("/steps/0/title").fill("Pod nima");
  // A lab that does not exist is found when the lesson is sent to review.
  await e.field("/labTemplate").fill("no-such-lab");
  await e.press(t.editor.submit);
  await expect(e.problems.first()).toHaveAttribute("data-problem", "/labTemplate");
  await expect(e.state).toHaveText(t.editor.state.draft);
  await expectAccessible(page, 1440);
  await e.field("/labTemplate").fill("");

  await e.press(t.editor.submit);
  await expect(e.said).toContainText(t.editor.submitted);
  await expect(e.state).toHaveText(t.editor.state.submitted);
  await expect(e.problems).toHaveCount(0);
  await expectNoStaffControls(e);
  // Until an administrator answers, the API takes no change of it, and the editor says so.
  await e.field("/title").fill("Yana bir oʻzgarish");
  await e.press(t.editor.saveDraft);
  await expect(e.main.getByRole("alert").filter({ hasText: t.errors.submitted })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // The state is on the list and on the home page too.
  await page.reload();
  await expect(e.state).toHaveText(t.editor.state.submitted);
  await page.goto(localized(LIST));
  await expect(
    page.getByRole("main").getByRole("row").filter({ hasText: "pod-xavfsizligi-kirish" }),
  ).toContainText(uz.teach.state.submitted);
  errors.expectNone();
});

test("a draft saved somewhere else in between is not overwritten without a question", async ({
  page,
}) => {
  const user = await teacher(page, editorPath(VISUAL.draft));
  const e = editor(page);
  const { t } = e;
  const another = (title: string) =>
    page.request.post(`${API_URL}/e2e/visual?user=${encodeURIComponent(user)}`, {
      data: { touch: VISUAL.draft, title },
    });

  await e.field("/title").fill("Mening sarlavham");
  expect((await another("Boshqa sarlavha")).ok()).toBe(true);
  await e.press(t.editor.saveDraft);
  const stale = e.root.locator("[data-stale]");
  await expect(stale).toContainText(t.editor.stale.text);
  await expect(e.dirty).toBeVisible();
  await expectAccessible(page, 1440);
  // The other copy replaces the form.
  await click(page, stale.getByRole("button", { name: t.editor.stale.theirs, exact: true }));
  await expect(e.field("/title")).toHaveValue("Boshqa sarlavha");
  await expect(stale).toHaveCount(0);

  // Again, and this time the form is saved over it.
  await e.field("/title").fill("Mening sarlavham");
  expect((await another("Yana boshqa")).ok()).toBe(true);
  await e.press(t.editor.saveDraft);
  await click(page, stale.getByRole("button", { name: t.editor.stale.mine, exact: true }));
  await expect(e.said).toContainText(t.editor.saved);
  await page.reload();
  await expect(e.field("/title")).toHaveValue("Mening sarlavham");
});

test("a published revision is looked at and restored as a draft; the file is exported", async ({
  page,
}) => {
  await teacher(page, editorPath(VISUAL.networkPolicy));
  const e = editor(page);
  const { t } = e;
  await expect(e.state).toHaveText(t.editor.state.published);
  const history = e.main.getByRole("table");
  await click(page, history.getByRole("link", { name: fill(t.history.viewName, { number: 1 }) }));
  await page.waitForURL((url) => url.searchParams.has("revision"));
  const revision = e.main.locator("[data-revision] [data-visual-player]");
  await expect(revision).toBeVisible();
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  await click(
    page,
    history.getByRole("button", { name: fill(t.history.restoreName, { number: 1 }) }),
  );
  const dialog = page.getByRole("dialog");
  await click(
    page,
    dialog.getByRole("button", { name: t.history.restoreConfirm.action, exact: true }),
  );
  await expect(dialog).toHaveCount(0);
  await expect(e.said).toContainText(fill(t.editor.restored, { number: 1 }));
  await expect(e.state).toHaveText(t.editor.state.draft);
  await expect(revision).toHaveCount(0);

  await e.press(t.editor.exportYaml);
  await expect(e.root.locator("[data-export=yaml]")).toHaveValue(/^slug: network-policy\n/);

  // The draft is thrown away after a question: what is published stays.
  await click(page, e.button(t.editor.discard));
  await expect(dialog).toContainText(t.editor.discardConfirm.title);
  await click(
    page,
    dialog.getByRole("button", { name: t.editor.discardConfirm.action, exact: true }),
  );
  await expect(dialog).toHaveCount(0);
  await expect(e.state).toHaveText(t.editor.state.published);
});

test("unsaved changes ask before the page is left, in both of the teacher's editors", async ({
  page,
}) => {
  const guard = uz.teach.unsaved;
  const dialog = page.getByRole("dialog");
  const back = () =>
    click(page, page.getByRole("link", { name: uz.teach.editor.back, exact: true }));
  for (const [path, change] of [
    [editorPath(VISUAL.draft), () => editor(page).field("/title").fill("Saqlanmagan")],
    [
      `/teach/content/lessons/${TEACH.draft}`,
      () => page.locator("#lesson-text-form input").first().fill("[SAQLANMAGAN]"),
    ],
  ] as const) {
    await teacher(page, path);
    // Nothing changed: the link just leaves.
    await back();
    await page.waitForURL((url) => url.pathname === localized(LIST));
    await page.goto(localized(path));

    await change();
    await back();
    await expect(dialog).toContainText(guard.title);
    await expectAccessible(page, 1440);
    // Staying is the first button, and the text is still there.
    await click(page, dialog.getByRole("button", { name: guard.cancel, exact: true }));
    await expect(dialog).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(localized(path));
    await back();
    await click(page, dialog.getByRole("button", { name: guard.leave, exact: true }));
    await page.waitForURL((url) => url.pathname === localized(LIST));
  }
});

test("my own visual lesson can be chosen in a text's block and for a lesson of that kind", async ({
  page,
}) => {
  await teacher(page, `/teach/content/lessons/${TEACH.draft}`);
  const main = page.getByRole("main");
  const b = uz.contentBlocks;
  await main.getByLabel(b.blocks.addType).last().selectOption("visual");
  await click(page, main.getByRole("button", { name: b.blocks.add, exact: true }).last());
  const block = main.locator("li[data-block]").last();
  // Unpublished ones too: an administrator publishes both after a review.
  const choices = block.locator("select").last().getByRole("option");
  await expect(choices.filter({ hasText: "Pod xavfsizligi: kirish" })).toHaveCount(1);
  await expect(choices.filter({ hasText: "NetworkPolicy" })).toHaveCount(1);

  await page.goto(localized(`/teach/content/lessons/new?course=${TEACH.course}`));
  await main.locator('select[name="kind"]').selectOption("visual");
  await expect(
    main.locator('select[name="visualId"]').getByRole("option").filter({
      hasText: "Pod xavfsizligi: kirish",
    }),
  ).toHaveCount(1);
});

test.describe("who may open the visual editor", () => {
  for (const role of ["aziza", "admin"]) {
    test(`${role === "aziza" ? "a learner" : "an administrator without the teacher role"} is refused`, async ({
      page,
    }) => {
      await signIn(page, { role });
      for (const path of [NEW, editorPath(VISUAL.draft)]) {
        await page.goto(localized(path));
        const main = page.getByRole("main");
        await expect(main.getByText(uz.teach.onlyTeachers)).toBeVisible();
        await expect(main.locator("[data-visual-editor], #visual-create")).toHaveCount(0);
      }
    });
  }

  test("a visual lesson that is not mine, or a bad id, is not found", async ({ page }) => {
    await teacher(page, LIST);
    for (const path of [
      editorPath("00000000-0000-7000-8000-0000000022ff"),
      editorPath("not-an-id"),
    ]) {
      expect((await page.goto(localized(path)))?.status()).toBe(404);
    }
  });
});

test("a learner's lesson pages do not load the editor's code", async ({ page }) => {
  /** The scripts a page loads, by address, with their text. */
  const scriptsOf = async (open: () => Promise<unknown>) => {
    const loaded: Promise<string>[] = [];
    const listen = (response: Response) => {
      if (response.request().resourceType() === "script" && response.ok()) {
        loaded.push(response.text().catch(() => ""));
      }
    };
    page.on("response", listen);
    await open();
    await page.waitForLoadState("networkidle");
    page.off("response", listen);
    return Promise.all(loaded);
  };
  // Words only the editor's own files have (packages/visual-editor/src).
  const editorCode = (source: string) =>
    source.includes("data-visual-editor") || source.includes("data-timeline");

  await signIn(page, { to: `/learn/${VISUAL_COURSE}/${VISUAL_LESSON.slug}` });
  const lesson = await scriptsOf(() => page.reload());
  await expect(page.locator("[data-visual-player]").first()).toBeVisible();
  expect(lesson.length).toBeGreaterThan(3);
  expect(lesson.filter(editorCode)).toHaveLength(0);
  const standalone = await scriptsOf(() => page.goto(localized("/visual/network-policy")));
  expect(standalone.filter(editorCode)).toHaveLength(0);

  // The measure itself works: the teacher's editor page does load it.
  await teacher(page, LIST);
  const editorPage = await scriptsOf(() => page.goto(localized(editorPath(VISUAL.draft))));
  expect(editorPage.filter(editorCode).length).toBeGreaterThan(0);
});

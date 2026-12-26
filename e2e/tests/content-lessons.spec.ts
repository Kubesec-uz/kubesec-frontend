import { locales } from "@kubesec/i18n";
import { expect, test } from "@playwright/test";
import { id } from "../api/http.ts";
import { VISUAL } from "../api/visual.ts";
import { ADMIN, editor, field, fill, otherEditor, signInAs } from "./content.ts";
import { click, expectAccessible, watchErrors } from "./helpers.ts";

/**
 * The lesson editor of the admin panel (step 21) against the fixture API (api/content.ts): the
 * text of a lesson in three languages with every block of the reading set, its way from a draft
 * through review to a published revision and back, the Markdown file, the metadata that all
 * languages share, and the teachers of a course.
 */

const COURSE = `/courses/${id(0x7102)}`;
/** The text lesson: published in Uzbek, a draft in Russian, nothing in English. */
const LESSON = id(0x7202);
const QUIZ = id(0x7205);
const lessonPath = (lesson: string, language?: string) =>
  `${COURSE}/lessons/${lesson}${language ? `?lang=${language}` : ""}`;

/** A 1×1 PNG: the smallest file the browser shows and the API takes. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

for (const language of locales) {
  test(`a lesson's text in ${language}: every block, refusals at their fields, preview`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await signInAs(page, lessonPath(LESSON, language), language);
    const { p, t, main, blocks, add, title, save, said, bar, preview, ...ui } = editor(
      page,
      language,
    );
    const f = p.fields;

    // The language being written is marked; one that readers do not get yet says what they get.
    await expect(ui.language(language)).toHaveAttribute("aria-current", "true");
    await expect(main.getByTestId("fallback-hint")).toHaveCount(language === "uz" ? 0 : 1);
    await title.fill(`[SARLAVHA ${language}]`);
    const before = await blocks.count();

    const heading = await add("heading");
    await field(heading, f.headingText).fill("[BOʻLIM]");
    await field(heading, f.anchor).fill("ikkinchi-bolim");

    const text = await add("richText");
    await field(text, f.text).fill("[MATN] **[QALIN]**");

    // Code keeps its tabs and line breaks.
    const code = await add("code");
    await field(code, f.language).selectOption("yaml");
    await field(code, f.filename).fill("pod.yaml");
    await field(code, f.code).fill("kind: Pod\n\tname: namuna\n");

    // A pasted session: lines after the prompt are commands, the rest is output.
    const terminal = await add("terminal");
    await field(terminal, f.transcript).fill("$ kubectl get pods\n[NATIJA]");
    await click(page, terminal.getByRole("button", { name: f.useTranscript, exact: true }));
    const line = (n: number, part: string) =>
      terminal.getByLabel(`${fill(f.lineN, { n })}: ${part}`, { exact: true });
    await expect(line(1, f.lineKind)).toHaveValue("command");
    await expect(line(1, f.lineText)).toHaveValue("kubectl get pods");
    await expect(line(2, f.lineKind)).toHaveValue("output");
    await expect(line(2, f.lineText)).toHaveValue("[NATIJA]");

    const callout = await add("callout");
    await field(callout, f.variant).selectOption("warning");
    await field(callout, f.calloutTitle).fill("[ESLATMA]");
    await field(callout, f.text).fill("[ESLATMA MATNI]");

    // An image needs its description: the form says so before anything is sent.
    const image = await add("image");
    await image.locator('input[type="file"]').setInputFiles({
      name: "pixel.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(image.locator("img")).toBeVisible();
    await save();
    await expect(image.getByText(p.problems.required)).toBeVisible();
    await field(image, f.alt).fill("[RASM TAVSIFI]");

    // A table grows by rows and columns; the first row is its header.
    const table = await add("table");
    const cell = (row: number, column: number) =>
      table.getByLabel(fill(f.cell, { row, column }), { exact: true });
    const header = (column: number) =>
      table.getByLabel(fill(f.headerCell, { column }), { exact: true });
    const columns = await table.getByLabel(new RegExp(`^${f.headerCell.split("{")[0]}`)).count();
    await click(page, table.getByRole("button", { name: f.addColumn, exact: true }));
    await expect(header(columns + 1)).toBeVisible();
    await click(page, table.getByRole("button", { name: f.addRow, exact: true }));
    for (let column = 1; column <= columns + 1; column++) {
      await header(column).fill(`USTUN-${column}`);
      await cell(1, column).fill(`KATAK-${column} \`kod\``);
    }
    await click(
      page,
      table.getByRole("button", { name: fill(f.removeColumn, { n: columns + 1 }), exact: true }),
    );
    await expect(header(columns + 1)).toHaveCount(0);

    // Tabs: each has a label and its own blocks.
    const tabs = await add("tabs");
    const tab = (n: number) => tabs.getByRole("group", { name: fill(f.tabN, { n }), exact: true });
    const addInTab = async (n: number, type: keyof typeof p.types) => {
      await tab(n).getByLabel(p.blocks.addType).selectOption(type);
      await click(page, tab(n).getByRole("button", { name: p.blocks.add, exact: true }));
    };
    await tab(1)
      .getByLabel(`${fill(f.tabN, { n: 1 })}: ${f.tabLabel}`)
      .fill("[TAB 1]");
    await tab(2)
      .getByLabel(`${fill(f.tabN, { n: 2 })}: ${f.tabLabel}`)
      .fill("[TAB 2]");
    await addInTab(1, "richText");
    await field(tab(1), f.text).fill("[TAB MATNI]");
    await addInTab(2, "code");
    await field(tab(2), f.code).fill("[422]");
    // A tab cannot hold tabs.
    await expect(tab(1).getByLabel(p.blocks.addType).locator('option[value="tabs"]')).toHaveCount(
      0,
    );

    const quiz = await add("quiz");
    await field(quiz, f.quiz).selectOption(QUIZ);
    const lab = await add("labLink");
    await field(lab, f.lab).selectOption("pss-fix-privileged");
    await field(lab, f.labLabel).fill("[LAB HAVOLASI]");

    // A visual lesson is chosen from the list of them, by title, slug and state; a block
    // without a choice never leaves the form.
    const visual = await add("visual");
    await expect(
      field(visual, f.visual).locator("option", {
        hasText: "NetworkPolicy qanday ishlaydi (network-policy",
      }),
    ).toHaveCount(1);
    const video = await add("video");
    await field(video, f.videoSource).selectOption("url");
    await field(video, f.url).fill("https://example.test/video");
    await expect(blocks).toHaveCount(before + 12);

    await save();
    await expect(visual.getByText(p.problems.required)).toBeVisible();
    await expect(bar.getByRole("alert")).toContainText(t.bar.fix);

    // A value the server refuses inside a tab is said at its field.
    await field(visual, f.visual).selectOption(VISUAL.networkPolicy);
    await save();
    await expect(visual.getByText(p.problems.required)).toHaveCount(0);
    await expect(tab(2).getByText(p.problems.invalid)).toBeVisible();
    await expect(tab(1).getByText(p.problems.invalid)).toHaveCount(0);
    await expect(heading.getByText(p.problems.invalid)).toHaveCount(0);
    await expect(bar.getByRole("alert")).toContainText(
      fill(t.bar.fixBlocks, { blocks: `${before + 8}` }),
    );
    await expect(said(t.said.saved)).toHaveCount(0);

    await field(tab(2), f.code).fill("apiVersion: v1");
    await save();
    await expect(said(t.said.saved)).toBeVisible();
    await expect(bar.getByRole("alert")).toHaveCount(0);

    // The preview draws every block as the reader's page does, in the language of the text.
    const reader = p.preview.reading[language];
    await click(page, ui.button(t.bar.preview));
    await expect(preview.getByRole("heading", { name: "[BOʻLIM]" })).toBeVisible();
    await expect(preview.getByText("[QALIN]")).toBeVisible();
    await expect(preview.getByText("pod.yaml")).toBeVisible();
    await expect(preview.getByText("kubectl get pods")).toBeVisible();
    await expect(preview.getByText("[ESLATMA MATNI]")).toBeVisible();
    await expect(preview.getByRole("img", { name: "[RASM TAVSIFI]" })).toBeVisible();
    await expect(preview.getByRole("columnheader", { name: "USTUN-1" })).toBeVisible();
    await expect(preview.getByRole("tab", { name: "[TAB 1]" })).toBeVisible();
    await expect(preview.getByText("[TAB MATNI]")).toBeVisible();
    await expect(preview.getByText("[LAB HAVOLASI]")).toBeVisible();
    await expect(preview.getByText(reader.visual, { exact: true })).toBeVisible();
    await expect(preview.getByText(reader.quiz, { exact: true })).toBeVisible();
    await expect(preview.getByText(reader.video, { exact: true })).toBeVisible();
    await expectAccessible(page, 1440);
    await click(page, ui.button(t.bar.hidePreview));

    // The keyboard moves a block and keeps the focus on the button; the move is announced.
    const up = blocks.last().locator('[data-control="up"]');
    await up.focus();
    await page.keyboard.press("Enter");
    await expect(
      blocks
        .nth(before + 10)
        .getByRole("group")
        .first(),
    ).toHaveAccessibleName(fill(p.blocks.label, { n: before + 11, type: p.types.video }));
    await expect(blocks.nth(before + 10).locator('[data-control="up"]')).toBeFocused();
    await expect(main.getByRole("status").filter({ hasText: p.types.video })).toHaveCount(1);
    await save();
    await expect(said(t.said.saved)).toBeVisible();

    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Everything comes back as it was written.
    await page.reload();
    await expect(title).toHaveValue(`[SARLAVHA ${language}]`);
    await expect(blocks).toHaveCount(before + 12);
    await expect(field(heading, f.anchor)).toHaveValue("ikkinchi-bolim");
    await expect(field(code, f.code)).toHaveValue("kind: Pod\n\tname: namuna\n");
    await expect(field(code, f.language)).toHaveValue("yaml");
    await expect(line(1, f.lineText)).toHaveValue("kubectl get pods");
    await expect(field(callout, f.variant)).toHaveValue("warning");
    await expect(field(image, f.alt)).toHaveValue("[RASM TAVSIFI]");
    await expect(header(columns)).toHaveValue(`USTUN-${columns}`);
    await expect(cell(1, 1)).toHaveValue("KATAK-1 `kod`");
    await expect(field(tab(1), f.text)).toHaveValue(/TAB MATNI/);
    await expect(field(tab(2), f.code)).toHaveValue("apiVersion: v1");
    await expect(field(quiz, f.quiz)).toHaveValue(QUIZ);
    await expect(field(lab, f.lab)).toHaveValue("pss-fix-privileged");
    // The video and the visual changed places.
    const moved = blocks
      .nth(before + 10)
      .getByRole("group")
      .first();
    await expect(field(moved, f.url)).toHaveValue("https://example.test/video");
    await expect(field(blocks.last(), f.visual)).toHaveValue(VISUAL.networkPolicy);
    // The language has a working copy now; readers still get what was published (Uzbek only).
    await expect(ui.state).toHaveText(t.state[language === "uz" ? "published" : "draft"]);
    errors.expectNone();
  });
}

test("a lesson's text: stale draft, review, return, publish, history, restore", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const user = await signInAs(page, lessonPath(LESSON));
  const { t, main, title, save, said, stale, dialog, confirm, history, ...ui } = editor(page);
  const text = { kind: "lessons", id: LESSON, locale: "uz" } as const;
  const seeded = "Konteynerdan qochish misollari";
  await expect(title).toHaveValue(seeded);
  await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.clean);

  await title.fill("[E2E 1]");
  await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.unsaved);
  await save();
  await expect(said(t.said.saved)).toBeVisible();

  // Someone else saves meanwhile: the form says who, keeps what was typed, and can put it over.
  await otherEditor(page, user, text);
  await title.fill("[E2E 2]");
  await save();
  await expect(stale).toContainText(t.stale.title);
  await expect(stale).toContainText("[ISM FAMILIYA] 1");
  await expect(title).toHaveValue("[E2E 2]");
  await click(page, stale.getByRole("button", { name: t.stale.overwrite, exact: true }));
  await expect(said(t.said.saved)).toBeVisible();
  await expect(stale).toHaveCount(0);
  await page.reload();
  await expect(title).toHaveValue("[E2E 2]");

  // Again, and this time the other person's text is taken.
  await otherEditor(page, user, text);
  await title.fill("[E2E 3]");
  await save();
  await expect(stale).toBeVisible();
  await click(page, stale.getByRole("button", { name: t.stale.load, exact: true }));
  await expect(dialog).toContainText(t.stale.loadConfirm.title);
  await confirm(t.stale.loadConfirm.action);
  await expect(title).toHaveValue("[BOSHQA MUHARRIR MATNI]");
  await expect(stale).toHaveCount(0);

  // Sent for review: it waits in the queue behind the older ones.
  await title.fill("[E2E 4]");
  await click(page, ui.button(t.bar.submit));
  await expect(said(t.said.submitted)).toBeVisible();
  await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.submitted);
  await page.goto("/content/review");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.last()).toContainText("[E2E 4]");
  await click(page, rows.last().getByRole("link", { name: "[E2E 4]" }));
  await expect(page).toHaveURL(new RegExp(`${LESSON}\\?lang=uz&review=1$`));

  // Review mode: what readers have now beside what was sent.
  const review = main.getByRole("region", { name: t.review.title, exact: true });
  await expect(
    review.getByRole("region", { name: fill(t.review.published, { number: 1 }) }),
  ).toContainText(seeded);
  await expect(review.getByRole("region", { name: t.review.submitted })).toContainText("[E2E 4]");
  await expect(ui.state).toHaveText(t.state.submitted);

  // Returned with a note: a draft again, and the note stays with it.
  await click(page, ui.button(t.bar.return));
  await expect(dialog).toContainText(t.returnDialog.title);
  await dialog.getByLabel(t.returnDialog.note).fill("[IZOH]");
  await confirm(t.returnDialog.action);
  await expect(said(t.said.returned)).toBeVisible();
  await page.reload();
  await expect(main.getByTestId("review-note")).toContainText("[IZOH]");
  await expect(review).toHaveCount(0);

  // Published: the second revision; the first one is in the history.
  await ui.publish();
  await expect(said(fill(t.said.published, { number: 2 }))).toBeVisible();
  await expect(history.locator("tbody tr")).toHaveCount(2);
  await expect(history.locator("tbody tr").first()).toContainText(t.state.published);
  await expect(history.locator("tbody tr").last()).toContainText(t.state.superseded);
  await expect(ui.button(t.bar.discard)).toHaveCount(0);

  // The first revision is looked at, then restored: into the draft, not to the readers.
  await click(
    page,
    history.getByRole("link", { name: fill(t.history.viewName, { number: 1 }), exact: true }),
  );
  const viewed = page.locator("section[aria-labelledby=revision]");
  await expect(viewed).toContainText("[SARLAVHA]");
  await expect(viewed).toContainText(seeded);
  await click(
    page,
    history.getByRole("button", { name: fill(t.history.restoreName, { number: 1 }), exact: true }),
  );
  await expect(dialog).toContainText(fill(t.history.restoreConfirm.title, { number: 1 }));
  await confirm(t.history.restoreConfirm.action);
  await expect(said(fill(t.said.restored, { number: 1 }))).toBeVisible();
  await expect(title).toHaveValue(seeded);
  await expect(viewed).toHaveCount(0);
  await expect(history.locator("tbody tr")).toHaveCount(2);

  // The draft is thrown away: the form shows what is published.
  await click(page, ui.button(t.bar.discard));
  await expect(dialog).toContainText(t.discardConfirm.title);
  await confirm(t.discardConfirm.action);
  await expect(said(t.said.discarded)).toBeVisible();
  await page.reload();
  await expect(title).toHaveValue("[E2E 4]");
  errors.expectNone();
});

test("a lesson's text as a Markdown file: export, an import with an error, a good file", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signInAs(page, lessonPath(LESSON));
  const { t, main, title, blocks, said, ...ui } = editor(page);
  const transfer = main.getByRole("region", { name: t.transfer.title, exact: true });

  // The file is a download with the text in it.
  const link = transfer.getByRole("link", { name: t.transfer.export, exact: true });
  const file = await page.request.get((await link.getAttribute("href")) ?? "");
  expect(file.status()).toBe(200);
  expect(file.headers()["content-type"]).toContain("text/markdown");
  expect(file.headers()["content-disposition"]).toContain("attachment");
  expect(await file.text()).toContain("title: Konteynerdan qochish misollari");

  // What the parser refuses is shown with its line; the text in the form stays.
  const source = transfer.getByLabel(new RegExp(`^${t.transfer.source}`));
  const load = transfer.getByRole("button", { name: t.transfer.import, exact: true });
  await expect(load).toBeDisabled();
  await source.fill("---\ntitle: [IMPORT]\n---\n\n## [BOʻLIM]\n\n::youtube{id=1}\n");
  await click(page, load);
  const refused = transfer.getByTestId("import-errors");
  await expect(refused).toContainText(t.transfer.failed);
  await expect(refused).toContainText("Line 7");
  await expect(refused).toContainText("youtube");
  await expect(title).toHaveValue("Konteynerdan qochish misollari");
  await expect(blocks).toHaveCount(2);

  // A good file, chosen from the disk: it becomes the draft, and nothing is published.
  await transfer.locator('input[type="file"]').setInputFiles({
    name: "dars.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("---\ntitle: [IMPORT]\n---\n\n## [BOʻLIM]\n\n[MATN 1]\n\n[MATN 2]\n"),
  });
  await expect(source).toHaveValue(/MATN 2/);
  await click(page, load);
  await expect(said(t.said.imported)).toBeVisible();
  await expect(refused).toHaveCount(0);
  await expect(title).toHaveValue("[IMPORT]");
  await expect(blocks).toHaveCount(3);
  await page.reload();
  await expect(title).toHaveValue("[IMPORT]");
  await expect(ui.state).toHaveText(t.state.published);
  await expect(ui.history.locator("tbody tr")).toHaveCount(1);
  errors.expectNone();
});

test("a lesson's details: level, sources with https only, prerequisites, module and place", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signInAs(page, lessonPath(LESSON));
  const t = ADMIN.uz.contentEditor.meta;
  const meta = page.getByRole("main").getByRole("region", { name: t.title, exact: true });
  const saveMeta = () => click(page, meta.getByRole("button", { name: t.save, exact: true }));

  await meta.getByRole("combobox", { name: t.level, exact: true }).selectOption("3");
  await meta.getByLabel(t.minutes, { exact: true }).fill("12");
  await meta.getByLabel(t.seconds, { exact: true }).fill("30");
  await meta.getByLabel(new RegExp(`^${t.lastChecked}`)).fill("2026-12-20");
  await meta
    .getByRole("combobox", { name: t.addPrerequisite, exact: true })
    .selectOption({ label: "Pod hujum yuzasi" });
  const prerequisites = meta.getByRole("group", { name: t.prerequisites, exact: true });
  await expect(prerequisites.getByRole("listitem")).toHaveText(/Pod hujum yuzasi/);
  await meta.getByRole("combobox", { name: t.addLab, exact: true }).selectOption("k8s-playground");

  // A source that is not https is held back at its field.
  await click(page, meta.getByRole("button", { name: t.addSource, exact: true }));
  const source = meta.getByRole("group", { name: fill(t.sourceN, { n: 1 }), exact: true });
  await field(source, t.sourceTitle).fill("[MANBA]");
  await field(source, t.sourceUrl).fill("http://example.test/manba");
  await saveMeta();
  await expect(source.getByText(t.https)).toBeVisible();
  await expect(meta.getByText(t.saved)).toHaveCount(0);
  await field(source, t.sourceUrl).fill("https://example.test/manba");

  await click(page, meta.getByRole("button", { name: t.addTool, exact: true }));
  const tool = meta.getByRole("group", { name: fill(t.toolN, { n: 1 }), exact: true });
  await field(tool, t.tool).fill("kubectl");
  await field(tool, t.version).fill("1.31");

  // Into the second module, as its first lesson.
  await meta.getByRole("combobox", { name: t.module, exact: true }).selectOption(id(0x7302));
  await meta.getByLabel(t.order, { exact: true }).fill("1");
  await saveMeta();
  await expect(meta.getByText(t.saved)).toBeVisible();

  await page.reload();
  await expect(meta.getByRole("combobox", { name: t.level, exact: true })).toHaveValue("3");
  await expect(meta.getByLabel(t.minutes, { exact: true })).toHaveValue("12");
  await expect(meta.getByLabel(t.seconds, { exact: true })).toHaveValue("30");
  await expect(meta.getByLabel(new RegExp(`^${t.lastChecked}`))).toHaveValue("2026-12-20");
  await expect(prerequisites.getByRole("listitem")).toHaveText(/Pod hujum yuzasi/);
  await expect(field(source, t.sourceUrl)).toHaveValue("https://example.test/manba");
  await expect(field(tool, t.version)).toHaveValue("1.31");
  await expect(meta.getByRole("combobox", { name: t.module, exact: true })).toHaveValue(id(0x7302));
  await expect(meta.getByLabel(t.order, { exact: true })).toHaveValue("1");
  // The course's structure has it there.
  await page.goto(COURSE);
  const lessons = page.getByRole("main").locator("a[href*='/lessons/0']");
  await expect(lessons.nth(1)).toHaveText("Konteynerdan qochish misollari");
  await expect(lessons.nth(2)).toHaveText("runAsNonRoot va runAsUser");
  errors.expectNone();
});

test("a course's teachers: holders of the role are searched, chosen and saved", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signInAs(page, COURSE);
  const t = ADMIN.uz.courseEditor.teachers;
  const panel = page.getByRole("main").getByRole("region", { name: t.title, exact: true });
  const teacher = (n: number) => panel.getByRole("checkbox", { name: `[ISM FAMILIYA] ${n}` });

  // Who teaches it now is checked; a blocked teacher is not offered, an invited one is marked.
  await expect(teacher(1)).toBeChecked();
  await expect(teacher(3)).not.toBeChecked();
  await expect(teacher(4)).toHaveCount(0);
  await expect(teacher(2)).toHaveCount(0);
  await expect(panel.getByText(t.invited)).toHaveCount(1);
  await expect(panel.getByRole("group")).toHaveAccessibleName(fill(t.legend, { count: 1 }));

  // The search narrows the list; the chosen stay in sight.
  await panel.getByRole("searchbox").fill("namuna3");
  await expect(teacher(5)).toHaveCount(0);
  await expect(teacher(1)).toBeChecked();
  await click(page, teacher(3));
  await expect(teacher(3)).toBeChecked();
  await click(page, panel.getByRole("button", { name: t.save, exact: true }));
  await expect(panel.getByText(t.saved)).toBeVisible();

  await page.reload();
  await expect(teacher(1)).toBeChecked();
  await expect(teacher(3)).toBeChecked();
  await expect(panel.getByRole("group")).toHaveAccessibleName(fill(t.legend, { count: 2 }));

  await panel.getByRole("searchbox").fill("yoʻq-bunday");
  await expect(panel.getByText(t.none)).toBeVisible();
  errors.expectNone();
});

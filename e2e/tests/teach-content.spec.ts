import { locales } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import { REVIEW_NOTE, TEACH } from "../api/teach.ts";
import { VISUAL } from "../api/visual.ts";
import { click, expectAccessible, localized, watchErrors } from "./helpers.ts";
import { field, fill, teachControl, teacher, WEB } from "./teach.ts";

/**
 * The texts of lessons in the teacher's area (step 21) against the fixture API (api/teach.ts):
 * the same block editor as the admin panel's, with "Submit for review" where the administrator
 * publishes. A draft is written and sent, a sent text is read-only, a returned one carries the
 * reviewer's note, a published lesson's shared details are closed, and a new lesson starts as an
 * Uzbek draft.
 */

const uz = WEB.uz;
const lessonPath = (lesson: string, language?: string) =>
  `/teach/content/lessons/${lesson}${language ? `?lang=${language}` : ""}`;

/** The parts of the editor page the tests use, in the page's language. */
function editor(page: Page, ui: keyof typeof WEB = "uz") {
  const t = WEB[ui].teach.editor;
  const b = WEB[ui].contentBlocks;
  const main = page.getByRole("main");
  const blocks = main.locator("li[data-block]:not(li[data-block] li[data-block])");
  const bar = main.getByRole("region", { name: t.bar.label, exact: true });
  const dialog = page.getByRole("dialog");
  return {
    t,
    b,
    main,
    blocks,
    bar,
    dialog,
    title: field(main.locator("#lesson-text-form"), t.fields.title),
    button: (name: string) => bar.getByRole("button", { name, exact: true }),
    save: () => click(page, bar.getByRole("button", { name: t.bar.save, exact: true })),
    said: (text: string) => bar.getByRole("status").filter({ hasText: text }),
    state: main.getByTestId("content-state"),
    language: (language: string) =>
      main.getByRole("navigation", { name: t.languages }).locator(`[data-language="${language}"]`),
    history: main.getByRole("table", { name: t.history.table }),
    async confirm(action: string) {
      await click(page, dialog.getByRole("button", { name: action, exact: true }));
      await expect(dialog).toHaveCount(0);
    },
    /** Adds a text block at the end and fills it. */
    async addText(text: string) {
      const count = await blocks.count();
      await main.getByLabel(b.blocks.addType).last().selectOption("richText");
      await click(page, main.getByRole("button", { name: b.blocks.add, exact: true }).last());
      await expect(blocks).toHaveCount(count + 1);
      await blocks
        .nth(count)
        .getByLabel(new RegExp(`^${b.fields.text}`))
        .fill(text);
    },
  };
}

test("the list: my drafts with their state, my courses with every lesson and language", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const t = uz.teach;
  await teacher(page, "/teach/content");
  const main = page.getByRole("main");
  const drafts = main.getByTestId("content-draft");
  await expect(drafts).toHaveCount(3);
  await expect(drafts.filter({ hasText: "[УРОК 1]" })).toContainText(REVIEW_NOTE);
  await expect(drafts.filter({ hasText: "[DARS 3]" })).toContainText(t.state.submitted);

  await expect(main.getByTestId("content-course")).toHaveCount(1);
  const lessons = main.getByTestId("content-lesson");
  await expect(lessons).toHaveCount(4);
  const first = lessons.filter({ hasText: "[DARS 1]" });
  await expect(first.getByRole("link")).toHaveCount(3);
  await expect(first.getByRole("link").first()).toContainText(t.state.published);
  await expect(first.getByRole("link").nth(2)).toContainText(t.state.missing);

  // Visual lessons are listed with their state, and each opens in the shared editor.
  const visuals = main.getByRole("table", { name: t.content.visual.title });
  await expect(visuals.getByRole("row")).toHaveCount(4);
  await expect(visuals).toContainText(t.state.submitted);
  await expect(visuals.getByRole("link", { name: "Pod xavfsizligi: kirish" })).toHaveAttribute(
    "href",
    localized(`/teach/content/visual/${VISUAL.draft}`),
  );

  await click(page, first.getByRole("link").nth(1));
  await page.waitForURL(
    (url) => url.pathname + url.search === localized(lessonPath(TEACH.published, "ru")),
  );
  errors.expectNone();
});

for (const locale of locales) {
  test(`a draft in ${locale}: written, saved, previewed, sent, read-only, returned`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    const user = await teacher(page, lessonPath(TEACH.draft), locale);
    const { t, b, main, blocks, bar, title, save, said, state, button, ...ui } = editor(
      page,
      locale,
    );
    const states = WEB[locale].teach.state;
    await expect(ui.language("uz")).toHaveAttribute("aria-current", "true");
    await expect(state).toHaveText(states.draft);
    await expect(title).toHaveValue("[DARS 2]");
    await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.clean);
    // Never published: the details all languages share are still the teacher's to set.
    await expect(main.getByTestId("meta-locked")).toHaveCount(0);
    await expect(main.getByRole("button", { name: t.meta.save, exact: true })).toBeVisible();
    // No publishing here.
    await expect(bar.getByRole("button")).toHaveText([
      t.bar.preview,
      t.bar.save,
      t.bar.submit,
      t.bar.discard,
    ]);

    // An empty title is refused at its field before anything is sent.
    await title.fill("");
    await save();
    await expect(bar.getByRole("alert")).toContainText(t.bar.fix);
    await title.fill(`[DARS 2, ${locale}]`);
    await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.unsaved);
    await ui.addText("[YANGI MATN] **[QALIN]**");
    await save();
    await expect(said(t.said.saved)).toBeVisible();
    await expect(main.getByTestId("content-dirty")).toHaveText(t.bar.clean);

    // The preview draws the text as the reader's page does.
    await click(page, button(t.bar.preview));
    const preview = main.locator("section", {
      has: page.getByRole("heading", { name: b.preview.title, exact: true }),
    });
    await expect(preview.locator("strong")).toHaveText("[QALIN]");
    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Stored: the page opened again has it.
    await page.reload();
    await expect(title).toHaveValue(`[DARS 2, ${locale}]`);
    await expect(blocks).toHaveCount(2);

    // Sent: read-only, with its state said.
    await click(page, button(t.bar.submit));
    await expect(main.getByTestId("submitted-note")).toBeVisible();
    await expect(state).toHaveText(states.submitted);
    await expect(title).toHaveCount(0);
    await expect(bar).toHaveCount(0);
    await expect(main.getByRole("heading", { name: t.submitted.title })).toBeVisible();
    await expect(main.locator("strong").filter({ hasText: "[QALIN]" })).toBeVisible();
    await expectAccessible(page, 1440);

    // The administrator returns it with a note: it is a draft again, with the note on top.
    await teachControl(page, user, {
      action: "return",
      lesson: TEACH.draft,
      locale: "uz",
      note: "[IZOH: MISOL QOʻSHING]",
    });
    await page.reload();
    await expect(state).toHaveText(states.returned);
    await expect(main.getByTestId("review-note")).toContainText("[IZOH: MISOL QOʻSHING]");
    await expect(main.getByTestId("review-note")).toContainText(t.returned.title);
    await expect(title).toHaveValue(`[DARS 2, ${locale}]`);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
    errors.expectNone();
  });
}

test("a submitted text cannot be changed; a returned one shows the reviewer's note", async ({
  page,
}) => {
  await teacher(page, lessonPath(TEACH.submitted));
  const { t, main, state, title, bar, ...ui } = editor(page);
  await expect(state).toHaveText(uz.teach.state.submitted);
  await expect(main.getByTestId("submitted-note")).toContainText(t.submitted.text);
  await expect(main.getByText("[YUBORILGAN MATN]")).toBeVisible();
  // A visual lesson in the text is drawn by the reader's renderer, with its player.
  const embed = main.locator('[data-block="visual"] [data-visual-embed="network-policy"]');
  await expect(embed.locator("[data-visual-player]")).toBeVisible();
  await expect(embed.getByRole("button", { name: uz.visual.next })).toBeVisible();
  await expect(title).toHaveCount(0);
  await expect(bar).toHaveCount(0);

  await page.goto(localized(lessonPath(TEACH.published, "ru")));
  await expect(ui.language("ru")).toHaveAttribute("aria-current", "true");
  await expect(state).toHaveText(uz.teach.state.returned);
  await expect(main.getByTestId("review-note")).toContainText(REVIEW_NOTE);
  // Readers of Russian still get the Uzbek text.
  await expect(main.getByTestId("fallback-hint")).toBeVisible();
  await expect(title).toHaveValue("[УРОК 1]");
  await expect(title).toHaveAttribute("lang", "ru");
});

test("a published lesson: details closed, history, only my own revision is restored", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await teacher(page, lessonPath(TEACH.published));
  const { t, main, state, title, said, bar, ...ui } = editor(page);
  await expect(state).toHaveText(uz.teach.state.published);
  await expect(main.getByTestId("meta-locked")).toHaveText(t.meta.locked);
  await expect(main.getByRole("button", { name: t.meta.save, exact: true })).toHaveCount(0);
  // The form starts from what readers have.
  await expect(title).toHaveValue("[DARS 1]");
  await expect(ui.history.getByRole("row")).toHaveCount(3);

  // The preview draws a visual lesson of the text with the reader's player; one that readers
  // cannot have yet is a short note, and the text around it stays.
  await click(page, ui.button(t.bar.preview));
  const preview = main.locator("section", {
    has: page.getByRole("heading", { name: uz.contentBlocks.preview.title, exact: true }),
  });
  await expect(
    preview.locator('[data-visual-embed="network-policy"] [data-visual-player]'),
  ).toBeVisible();
  await expect(preview.locator('[data-visual-embed="missing"]')).toContainText(uz.visual.missing);
  await expect(preview.getByText("[MATN, 2-NASHR]")).toBeVisible();
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });
  await click(page, ui.button(t.bar.hidePreview));

  // An earlier revision, drawn as it was.
  await click(
    page,
    ui.history.getByRole("link", { name: fill(t.history.viewName, { number: 1 }), exact: true }),
  );
  await page.waitForURL((url) => url.searchParams.has("revision"));
  await expect(main.getByText("[MATN, 1-NASHR]")).toBeVisible();
  await expectAccessible(page, 1440);

  // Somebody else wrote revision 1: the API refuses, and the page says why.
  await click(
    page,
    ui.history.getByRole("button", {
      name: fill(t.history.restoreName, { number: 1 }),
      exact: true,
    }),
  );
  await ui.confirm(t.history.restoreConfirm.action);
  await expect(bar.getByText(t.history.notYours)).toBeVisible();
  await expect(state).toHaveText(uz.teach.state.published);

  await click(
    page,
    ui.history.getByRole("button", {
      name: fill(t.history.restoreName, { number: 2 }),
      exact: true,
    }),
  );
  await ui.confirm(t.history.restoreConfirm.action);
  await expect(said(fill(t.said.restored, { number: 2 }))).toBeVisible();
  await expect(state).toHaveText(uz.teach.state.draft);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  errors.expectNone();
});

test("a draft somebody else saved meanwhile is not overwritten without asking", async ({
  page,
}) => {
  const user = await teacher(page, lessonPath(TEACH.draft));
  const { t, main, title, save, said, ...ui } = editor(page);
  const stale = main.getByTestId("stale-draft");
  await title.fill("[MENING MATNIM]");
  await teachControl(page, user, { action: "save", lesson: TEACH.draft, locale: "uz" });
  await save();
  await expect(stale).toContainText(t.stale.title);
  // What was typed is still in the form.
  await expect(title).toHaveValue("[MENING MATNIM]");
  await expectAccessible(page, 1440);

  // Theirs instead of mine.
  await click(page, stale.getByRole("button", { name: t.stale.load, exact: true }));
  await ui.confirm(t.stale.loadConfirm.action);
  await expect(title).toHaveValue("[BOSHQA ODAM SAQLAGAN]");
  await expect(stale).toHaveCount(0);

  // Or mine over theirs.
  await title.fill("[MENING MATNIM]");
  await teachControl(page, user, { action: "save", lesson: TEACH.draft, locale: "uz" });
  await save();
  await click(page, stale.getByRole("button", { name: t.stale.overwrite, exact: true }));
  await expect(said(t.said.saved)).toBeVisible();
  await page.reload();
  await expect(title).toHaveValue("[MENING MATNIM]");

  // Thrown away: the lesson has no text in this language again.
  await click(page, ui.button(t.bar.discard));
  await ui.confirm(t.discardConfirm.action);
  await expect(ui.state).toHaveText(uz.teach.state.missing);
});

test("a new lesson in my course starts as an Uzbek draft", async ({ page }) => {
  const errors = watchErrors(page);
  const t = uz.teach.content;
  await teacher(page, "/teach/content");
  await click(
    page,
    page.getByRole("main").getByRole("link", { name: fill(t.newLessonIn, { title: "[KURS 1]" }) }),
  );
  await page.waitForURL((url) => url.pathname === localized("/teach/content/lessons/new"));
  const main = page.getByRole("main");
  const create = () =>
    click(page, main.getByRole("button", { name: t.create.submit, exact: true }));
  await expect(main.getByLabel(t.create.module).getByRole("option")).toHaveText([
    "[MODUL 1]",
    "[MODUL 2]",
  ]);
  await expectAccessible(page, 1440);

  // An address another lesson of the course has.
  await main.getByLabel(t.create.name).fill("[YANGI DARS]");
  await main.getByLabel(t.create.slug).fill("dars-1");
  await create();
  await expect(main.getByText(t.create.slugTaken)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  await main.getByLabel(t.create.module).selectOption({ label: "[MODUL 2]" });
  await main.getByLabel(t.create.slug).fill("yangi-dars");
  await create();
  await page.waitForURL((url) => /\/teach\/content\/lessons\/[0-9a-f-]{36}$/.test(url.pathname));
  const { title, state } = editor(page);
  await expect(title).toHaveValue("[YANGI DARS]");
  await expect(state).toHaveText(uz.teach.state.draft);

  await page.goto(localized("/teach/content"));
  await expect(page.getByRole("main").getByTestId("content-lesson")).toHaveCount(5);
  await expect(page.getByRole("main").getByTestId("content-draft")).toHaveCount(4);
  errors.expectNone();
});

/** A 1×1 PNG, and one padded to `bytes` bytes (the decoder never reads the padding). */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const pngOf = (bytes: number) => Buffer.concat([PNG, Buffer.alloc(bytes - PNG.length)]);
const MIB = 1024 * 1024;

test("what the API refuses is shown at its block; an image of 1.5 MiB is taken, a larger one is not", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await teacher(page, lessonPath(TEACH.draft));
  const { t, b, main, blocks, bar, save, said } = editor(page);
  const add = async (type: string) => {
    const count = await blocks.count();
    await main.getByLabel(b.blocks.addType).last().selectOption(type);
    await click(page, main.getByRole("button", { name: b.blocks.add, exact: true }).last());
    await expect(blocks).toHaveCount(count + 1);
    return blocks.nth(count);
  };

  // A rule only the API knows (the fixture refuses the text "[422]" with a pointer to it).
  const heading = await add("heading");
  await field(heading, b.fields.headingText).fill("[422]");
  await save();
  await expect(heading.getByRole("alert")).toBeVisible();
  await expect(bar.getByRole("alert")).toContainText(fill(t.bar.fixBlocks, { blocks: 2 }));
  await expect(blocks.first().getByRole("alert")).toHaveCount(0);
  await expectAccessible(page, 1440);
  await field(heading, b.fields.headingText).fill("[SARLAVHA]");

  const image = await add("image");
  const file = image.locator('input[type="file"]');
  await file.setInputFiles({
    name: "katta.png",
    mimeType: "image/png",
    buffer: pngOf(2 * MIB + 1),
  });
  await expect(image.getByText(b.image.tooLarge)).toBeVisible();
  await expect(image.locator("img")).toHaveCount(0);
  // Over the 1 MB a Server Action takes unless the app says otherwise.
  await file.setInputFiles({ name: "rasm.png", mimeType: "image/png", buffer: pngOf(1.5 * MIB) });
  await expect(image.locator("img")).toBeVisible();
  await expect(image.getByText(b.image.tooLarge)).toHaveCount(0);
  await field(image, b.fields.alt).fill("[RASM TAVSIFI]");
  await save();
  await expect(said(t.said.saved)).toBeVisible();
  await page.reload();
  await expect(blocks).toHaveCount(3);
  await expect(blocks.nth(2).locator("img")).toBeVisible();
  errors.expectNone();
});

test("the details every language shares are saved by themselves, while nothing is published", async ({
  page,
}) => {
  await teacher(page, lessonPath(TEACH.draft));
  const { t, main } = editor(page);
  const m = t.meta;
  const meta = main.locator("section", { has: page.getByRole("heading", { name: m.title }) });
  const saveMeta = () => click(page, meta.getByRole("button", { name: m.save, exact: true }));

  await field(meta, m.level).selectOption("2");
  await field(meta, m.minutes).fill("25");
  await click(page, meta.getByRole("checkbox", { name: "[DARS 1]" }));
  // A source needs a title and an https address: said before anything is sent.
  await click(page, meta.getByRole("button", { name: m.addSource, exact: true }));
  const source = meta.getByRole("group", { name: fill(m.sourceN, { n: 1 }) });
  await field(source, m.sourceTitle).fill("[MANBA]");
  await field(source, m.sourceUrl).fill("http://example.test/a");
  await saveMeta();
  await expect(meta.getByText(m.incomplete)).toBeVisible();
  await field(source, m.sourceUrl).fill("https://example.test/a");
  await click(page, meta.getByRole("button", { name: m.addTool, exact: true }));
  const tool = meta.getByRole("group", { name: fill(m.toolN, { n: 1 }) });
  await field(tool, m.tool).fill("kubectl");
  await field(tool, m.version).fill("1.30");
  await saveMeta();
  await expect(meta.getByRole("status").filter({ hasText: m.saved })).toBeVisible();
  await expectAccessible(page, 1440);

  // Stored, and the same in another language of the lesson.
  await page.goto(localized(lessonPath(TEACH.draft, "ru")));
  await expect(field(meta, m.level)).toHaveValue("2");
  await expect(field(meta, m.minutes)).toHaveValue("25");
  await expect(meta.getByRole("checkbox", { name: "[DARS 1]" })).toBeChecked();
  await expect(field(source, m.sourceUrl)).toHaveValue("https://example.test/a");
  await expect(field(tool, m.version)).toHaveValue("1.30");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
});

test("a new lesson that shows one of my visual lessons", async ({ page }) => {
  const t = uz.teach.content.create;
  await teacher(page, `/teach/content/lessons/new?course=${TEACH.course}`);
  const main = page.getByRole("main");
  await main.getByLabel(t.name).fill("[VIZUAL DARS SAHIFASI]");
  // The visual lesson is asked for only for that kind.
  await expect(field(main, t.visual)).toHaveCount(0);
  await field(main, t.kind).selectOption("visual");
  const visual = main.locator('select[name="visualId"]');
  await expect(visual.getByRole("option")).toHaveCount(3);
  await visual.selectOption(VISUAL.draft);
  await expectAccessible(page, 1440);
  await click(page, main.getByRole("button", { name: t.submit, exact: true }));
  await page.waitForURL((url) => /\/teach\/content\/lessons\/[0-9a-f-]{36}$/.test(url.pathname));
  await expect(editor(page).title).toHaveValue("[VIZUAL DARS SAHIFASI]");
  await expect(page.getByText(uz.teach.kind.visual, { exact: true }).first()).toBeVisible();

  await page.goto(localized("/teach/content"));
  const row = page.getByRole("main").getByTestId("content-lesson").filter({
    hasText: "[VIZUAL DARS SAHIFASI]",
  });
  await expect(row).toContainText(uz.teach.kind.visual);
});

test("a lesson of a course I do not teach is not found", async ({ page }) => {
  await teacher(page, "/teach/content");
  expect((await page.goto(localized(lessonPath(TEACH.foreign))))?.status()).toBe(404);
  const none = await page.goto(localized(`/teach/content/lessons/new?course=${TEACH.otherCourse}`));
  expect(none?.status()).toBe(404);
});

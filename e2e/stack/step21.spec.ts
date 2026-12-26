import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { load } from "js-yaml";
import { editor } from "../tests/content.ts";
import { click } from "../tests/helpers.ts";
import { lessonEditor } from "../tests/teach.ts";
import { visualEditor, writeStep } from "../tests/visual-editor.ts";
import { ADMIN, API, WEB } from "./env.ts";
import { register, signInStaff, staffOnce } from "./people.ts";
import {
  accessToken,
  ADMIN_T,
  field,
  fill,
  LOCALES,
  MENU,
  png,
  PSQL,
  speak,
  sql,
  UUID,
  WEB_T,
  type Locale,
} from "./tools.ts";

/**
 * Step 21 against the running stack, in Uzbek, Russian and English: the lesson drafts that
 * `core-api content import` made, a course and a docs page the run writes and publishes itself,
 * visual lessons from their files to a learner's last step, the teacher's area with review by an
 * administrator, and what a learner may and may not read.
 *
 * It needs `KUBESEC_STACK_PSQL` (see step20.spec.ts) and the drafts of kubesec-backend's
 * `content/` imported (`core-api content import`); `KUBESEC_CONTENT_DIR` names that directory
 * when the repository is not next to this one. The run changes no imported text for good: what
 * it publishes is its own course, docs page and visual lessons, named after the run, and they
 * stay on the stack.
 */

test.skip(!PSQL, "KUBESEC_STACK_PSQL is not set");
test.describe.configure({ mode: "serial" });

const CONTENT =
  process.env.KUBESEC_CONTENT_DIR ??
  new URL("../../../kubesec-backend/content", import.meta.url).pathname;
const RUN = randomUUID().slice(0, 8);
const ADMIN_LOGIN = "admin@kubesec.example";
const TEACHER_LOGIN = "teacher@kubesec.example";

/** The imported course the run reads, and its first lesson: files of `content/`. */
const IMPORTED = { code: "K8S-101", lesson: "01-pod-loglari-va-yorliqlar", title: "" };
IMPORTED.title =
  /^title:\n {2}uz: "(.*)"$/m.exec(
    readFileSync(join(CONTENT, "courses", `${IMPORTED.code}.yaml`), "utf8"),
  )?.[1] ?? "";
const lessonFile = (locale: Locale) =>
  readFileSync(join(CONTENT, "lessons", IMPORTED.code, `${IMPORTED.lesson}.${locale}.md`), "utf8");
/** A value of a file's front matter (`title: "…"`). */
const frontMatter = (source: string, key: string) =>
  new RegExp(`^${key}: "(.*)"$`, "m").exec(source)?.[1] ?? "";

/** What the run makes, for the tests that follow. */
const made = {
  course: { id: "", slug: "", title: `E2E kurs ${RUN}`, module: `E2E modul ${RUN}` },
  lesson: {
    id: "",
    slug: "",
    title: { uz: `E2E dars ${RUN}`, ru: `E2E урок ${RUN}` },
    first: `Birinchi nashr matni ${RUN}.`,
    second: `Ikkinchi nashr matni ${RUN}.`,
    ru: `Текст на русском ${RUN}.`,
  },
};

const administrator = async (browser: Browser) =>
  (await staffOnce(browser, ADMIN_LOGIN, "admin")).page;

const teacherOnWeb = async (browser: Browser) =>
  (await staffOnce(browser, TEACHER_LOGIN, "web")).page;

/** A request to core-api as the person of `token`. */
const api = (request: APIRequestContext, token: string) => {
  const headers = { host: API.host, authorization: `Bearer ${token}` };
  return {
    get: (path: string) => request.get(`${API.url}/api/v1${path}`, { headers }),
    send: (method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, data?: unknown) =>
      request.fetch(`${API.url}/api/v1${path}`, { method, headers, data }),
  };
};

const lessonPage = (course: string, lesson: string, language: Locale) =>
  `${ADMIN}/courses/${course}/lessons/${lesson}?lang=${language}`;

test.afterAll(async ({ browser }) => {
  // The administrator's profile goes back to Uzbek, which the other specs' sign-ins expect.
  await speak(await administrator(browser), "uz").catch(() => undefined);
});

// --- administrator: the imported drafts --------------------------------------------------------

test("admin: an imported lesson draft opens in uz, ru and en, is edited and previewed, and stays a draft", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const page = await administrator(browser);
  const [[course, lesson]] = sql(
    `SELECT l.course_id, l.id FROM catalog.lessons l JOIN catalog.courses c ON c.id = l.course_id
     WHERE c.code = '${IMPORTED.code}' AND l.slug = '${IMPORTED.lesson.slice(3)}';`,
  ) as [[string, string]];
  const marker = `E2E ${RUN}`;

  for (const language of LOCALES) {
    // The panel speaks the language too; the way in is the list of courses.
    await speak(page, language);
    const source = lessonFile(language);
    const { p, t, main, blocks, add, title, save, said, state, preview, ...ui } = editor(
      page,
      language,
    );
    if (language === "uz") {
      await page.goto(`${ADMIN}/courses?status=draft`);
      await click(page, page.getByRole("main").getByRole("link", { name: IMPORTED.title }));
      await page.waitForURL(`${ADMIN}/courses/${course}`);
      await click(
        page,
        page.getByRole("main").getByRole("link", { name: frontMatter(source, "title") }),
      );
      await page.waitForURL((url) => url.pathname.endsWith(`/lessons/${lesson}`));
    } else {
      // The other languages are a tab away from the Uzbek text.
      await page.goto(lessonPage(course, lesson, "uz"));
      await click(page, ui.language(language));
      await page.waitForURL(lessonPage(course, lesson, language));
    }

    // The file's text, as a draft: nothing of it is published.
    await expect(title).toHaveValue(frontMatter(source, "title"));
    await expect(title).toHaveAttribute("lang", language);
    await expect(state).toHaveText(t.state.draft);
    await expect(ui.history).toHaveCount(0);
    await expect(main.getByText(t.history.empty, { exact: true })).toBeVisible();
    const written = await blocks.count();
    expect(written).toBeGreaterThan(3);

    // Edited: one more paragraph, saved and still there after a reload.
    await field(await add("richText"), p.fields.text).fill(marker);
    await save();
    await expect(said(t.said.saved)).toBeVisible();
    await page.reload();
    await expect(blocks).toHaveCount(written + 1);
    await expect(state).toHaveText(t.state.draft);

    // Previewed as readers would get it, in the text's language.
    await click(page, ui.button(t.bar.preview));
    await expect(preview.getByText(marker)).toBeVisible();
    await expect(preview.getByRole("heading").first()).toBeVisible();
    await click(page, ui.button(t.bar.hidePreview));

    // The file again: imported over the draft, which is the text of the file as before.
    const transfer = main.getByRole("region", { name: t.transfer.title, exact: true });
    await transfer.getByLabel(t.transfer.source).fill(source);
    await click(page, transfer.getByRole("button", { name: t.transfer.import, exact: true }));
    await expect(said(t.said.imported)).toBeVisible();
    await expect(blocks).toHaveCount(written);
    await expect(main.getByText(marker)).toHaveCount(0);
    await expect(state).toHaveText(t.state.draft);
  }
  await speak(page, "uz");
  expect(
    sql(
      `SELECT locale, state FROM catalog.content_revisions WHERE owner_id = '${lesson}' ORDER BY locale;`,
    ),
  ).toEqual([
    ["en", "draft"],
    ["ru", "draft"],
    ["uz", "draft"],
  ]);
});

// --- administrator: a course of the run --------------------------------------------------------

test("admin: a new course with a text lesson; published, a second revision, history and restore", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const page = await administrator(browser);
  await speak(page, "uz");
  const c = ADMIN_T.uz.courseEditor;
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });

  // The course, a module and a text lesson.
  await page.goto(`${ADMIN}/courses`);
  await click(page, page.getByRole("link", { name: ADMIN_T.uz.courses.add }).first());
  await field(main, c.fields.name).fill(made.course.title);
  await field(main, c.fields.code).fill(`S21-${RUN}`);
  await click(page, button(c.create));
  await expect(page.locator("h1")).toHaveText(made.course.title);
  made.course.id = new RegExp(`/courses/(${UUID})`).exec(page.url())?.[1] ?? "";
  expect(made.course.id).not.toBe("");
  await click(page, button(c.addModule));
  await page.getByRole("dialog").getByRole("textbox").fill(made.course.module);
  await click(
    page,
    page.getByRole("dialog").getByRole("button", { name: ADMIN_T.uz.form.add, exact: true }),
  );
  await click(
    page,
    page.getByRole("link", { name: fill(c.addLessonTo, { module: made.course.module }) }),
  );
  await page.getByLabel(ADMIN_T.uz.lessonEditor.fields.title).fill(made.lesson.title.uz);
  await page.getByLabel(ADMIN_T.uz.lessonEditor.fields.kind).selectOption("text");
  await click(page, button(ADMIN_T.uz.lessonEditor.create));
  await expect(page.locator("h1")).toHaveText(made.lesson.title.uz);
  made.lesson.id = new RegExp(`/lessons/(${UUID})`).exec(page.url())?.[1] ?? "";
  expect(made.lesson.id).not.toBe("");

  // The course editor's "new lesson" publishes what it saves (backend D-240): the title alone is
  // revision 1. The text is written here and published as revision 2.
  const { p, t, add, title, blocks, said, state, history, dialog, confirm, publish, ...ui } =
    editor(page);
  const text = () => field(blocks.last(), p.fields.text);
  await expect(state).toHaveText(t.state.published);
  await expect(history.locator("tbody tr")).toHaveCount(1);
  await expect(title).toHaveValue(made.lesson.title.uz);
  await expect(blocks).toHaveCount(0);
  await add("richText");
  await text().fill(made.lesson.first);
  await publish();
  await expect(said(fill(t.said.published, { number: 2 }))).toBeVisible();
  await expect(state).toHaveText(t.state.published);

  // The course is published with it, and the seeded teacher teaches it.
  await click(page, main.getByRole("link", { name: `← ${made.course.title}` }));
  await expect(main.getByRole("region", { name: c.structure })).toBeVisible();
  await click(page, button(c.setStatus.published));
  await expect(main.getByText(c.statusText.published)).toBeVisible();
  // The panel offers the accounts with the teacher role that the API knows: those who have
  // signed in at least once.
  await (await teacherOnWeb(browser)).goto(`${WEB}/uz/teach`);
  await page.reload();
  const teachers = main.getByRole("region", { name: c.teachers.title, exact: true });
  await teachers.getByRole("searchbox").fill(TEACHER_LOGIN);
  const teacher = teachers.getByRole("checkbox");
  await expect(teacher).toHaveCount(1);
  await click(page, teacher);
  await click(page, teachers.getByRole("button", { name: c.teachers.save, exact: true }));
  await expect(teachers.getByText(c.teachers.saved)).toBeVisible();
  [[made.course.slug, made.lesson.slug]] = sql(
    `SELECT c.slug, l.slug FROM catalog.lessons l JOIN catalog.courses c ON c.id = l.course_id
     WHERE l.id = '${made.lesson.id}' AND c.status = 'published';`,
  ) as [[string, string]];
  expect(
    sql(`SELECT count(*) FROM catalog.course_teachers WHERE course_id = '${made.course.id}';`),
  ).toEqual([["1"]]);

  // Another revision replaces it for readers; the history has them all.
  await page.goto(lessonPage(made.course.id, made.lesson.id, "uz"));
  await text().fill(made.lesson.second);
  await publish();
  await expect(said(fill(t.said.published, { number: 3 }))).toBeVisible();
  const rows = history.locator("tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText(t.state.published);
  await expect(rows.nth(1)).toContainText(t.state.superseded);

  // Revision 2 is looked at as it was, then restored: a draft, published as revision 4.
  await click(
    page,
    history.getByRole("link", { name: fill(t.history.viewName, { number: 2 }), exact: true }),
  );
  await page.waitForURL((url) => url.searchParams.has("revision"));
  await expect(page.locator("section[aria-labelledby=revision]")).toContainText(made.lesson.first);
  await click(
    page,
    history.getByRole("button", { name: fill(t.history.restoreName, { number: 2 }), exact: true }),
  );
  await expect(dialog).toContainText(fill(t.history.restoreConfirm.title, { number: 2 }));
  await confirm(t.history.restoreConfirm.action);
  await expect(said(fill(t.said.restored, { number: 2 }))).toBeVisible();
  await expect(page.locator("section[aria-labelledby=revision]")).toHaveCount(0);
  await expect(text()).toHaveValue(made.lesson.first);
  // Readers still have revision 3: the restored text waits as a draft.
  expect(
    sql(
      `SELECT state FROM catalog.content_revisions WHERE owner_id = '${made.lesson.id}'
       AND locale = 'uz' AND state IN ('draft', 'published') ORDER BY state;`,
    ),
  ).toEqual([["draft"], ["published"]]);
  await publish();
  await expect(said(fill(t.said.published, { number: 4 }))).toBeVisible();
  await expect(rows).toHaveCount(4);

  // Russian has its own text; English is left to the Uzbek one.
  await click(page, ui.language("ru"));
  await page.waitForURL(lessonPage(made.course.id, made.lesson.id, "ru"));
  await expect(main.getByTestId("fallback-hint")).toBeVisible();
  await title.fill(made.lesson.title.ru);
  if ((await blocks.count()) === 0) await add("richText");
  await text().fill(made.lesson.ru);
  await publish();
  await expect(said(fill(t.said.published, { number: 1 }))).toBeVisible();
  expect(
    sql(
      `SELECT locale, state, number FROM catalog.content_revisions
       WHERE owner_id = '${made.lesson.id}' ORDER BY locale, number;`,
    ),
  ).toEqual([
    ["ru", "published", "1"],
    ["uz", "superseded", "1"],
    ["uz", "superseded", "2"],
    ["uz", "superseded", "3"],
    ["uz", "published", "4"],
  ]);
});

/** The same administrator signed in once more, somewhere else: the second session. */
let elsewhere: Awaited<ReturnType<typeof signInStaff>> | undefined;

test("admin: a draft saved in another session is not overwritten: the editor asks, the API answers 409", async ({
  browser,
  request,
}) => {
  test.setTimeout(240_000);
  const page = await administrator(browser);
  await speak(page, "uz");
  elsewhere = await signInStaff(browser, ADMIN_LOGIN, "admin");
  const second = elsewhere.page;
  const address = lessonPage(made.course.id, made.lesson.id, "uz");
  const mine = editor(page);
  const theirs = editor(second);
  const { t } = mine;

  // Both windows have the same draft open; the second saves first.
  await page.goto(address);
  await mine.title.fill(`Birinchi oyna ${RUN}`);
  await mine.save();
  await expect(mine.said(t.said.saved)).toBeVisible();
  await second.goto(address);
  await expect(theirs.title).toHaveValue(`Birinchi oyna ${RUN}`);
  await theirs.title.fill(`Ikkinchi oyna ${RUN}`);
  await theirs.save();
  await expect(theirs.said(t.said.saved)).toBeVisible();

  // The first window saves after it: asked, with what was typed still in the form, and the
  // stored draft is still the second window's.
  await mine.title.fill(`Birinchi oyna, yana ${RUN}`);
  await mine.save();
  await expect(mine.stale).toContainText(t.stale.title);
  await expect(mine.title).toHaveValue(`Birinchi oyna, yana ${RUN}`);
  const stored = () =>
    sql(
      `SELECT title FROM catalog.content_revisions
       WHERE owner_id = '${made.lesson.id}' AND locale = 'uz' AND state = 'draft';`,
    );
  expect(stored()).toEqual([[`Ikkinchi oyna ${RUN}`]]);

  // The API itself: a save from a copy older than the working one is 409 `stale-draft`.
  const as = api(request, await accessToken(second, request));
  const content = `/admin/content/lessons/${made.lesson.id}/uz`;
  const detail = (await (await as.get(content)).json()) as {
    working: { blocks: unknown[]; updatedAt: string };
  };
  const stale = await as.send("PUT", `${content}/draft`, {
    title: "API",
    blocks: detail.working.blocks,
    baseUpdatedAt: new Date(Date.parse(detail.working.updatedAt) - 60_000).toISOString(),
  });
  expect(stale.status()).toBe(409);
  expect(((await stale.json()) as { code: string }).code).toBe("stale-draft");
  expect(stored()).toEqual([[`Ikkinchi oyna ${RUN}`]]);

  // Theirs is loaded after a question; then mine goes over theirs, said so by the button.
  await click(page, mine.stale.getByRole("button", { name: t.stale.load, exact: true }));
  await expect(mine.dialog).toContainText(t.stale.loadConfirm.title);
  await mine.confirm(t.stale.loadConfirm.action);
  await expect(mine.title).toHaveValue(`Ikkinchi oyna ${RUN}`);
  await expect(mine.stale).toHaveCount(0);
  // (The token's round trip took the second window away from the editor.)
  await second.goto(address);
  await theirs.title.fill(`Ikkinchi oyna, yana ${RUN}`);
  await theirs.save();
  await expect(theirs.said(t.said.saved)).toBeVisible();
  await mine.title.fill(`Birinchi oyna, uchinchi marta ${RUN}`);
  await mine.save();
  await click(page, mine.stale.getByRole("button", { name: t.stale.overwrite, exact: true }));
  await expect(mine.said(t.said.saved)).toBeVisible();
  expect(stored()).toEqual([[`Birinchi oyna, uchinchi marta ${RUN}`]]);

  // The draft is thrown away: readers keep revision 4, and the text has no working copy again.
  await click(page, mine.button(t.bar.discard));
  await mine.confirm(t.discardConfirm.action);
  await expect(mine.said(t.said.discarded)).toBeVisible();
  await expect(mine.title).toHaveValue(made.lesson.title.uz);
  expect(stored()).toEqual([]);
});

test("admin: a first draft saved in another session is not overwritten either", async ({
  browser,
}) => {
  // The editor was opened on a text without a working copy, so it has none to name (backend D-260).
  test.setTimeout(120_000);
  const page = await administrator(browser);
  const second = elsewhere!.page;
  const address = lessonPage(made.course.id, made.lesson.id, "uz");
  const mine = editor(page);
  const theirs = editor(second);
  const { t } = mine;

  // Nothing but revision 4 when both windows open the text.
  await page.goto(address);
  await second.goto(address);
  await theirs.title.fill(`Ikkinchi oyna ${RUN}`);
  await theirs.save();
  await expect(theirs.said(t.said.saved)).toBeVisible();
  await mine.title.fill(`Birinchi oyna ${RUN}`);
  await mine.save();
  const asked = await mine.stale
    .or(mine.said(t.said.saved))
    .first()
    .textContent()
    .then((text) => text?.includes(t.stale.title) ?? false);
  const [[kept]] = sql(
    `SELECT title FROM catalog.content_revisions
     WHERE owner_id = '${made.lesson.id}' AND locale = 'uz' AND state = 'draft';`,
  ) as [[string]];

  // The draft goes whatever happened, so the tests after this one start from revision 4.
  await second.goto(address);
  await click(second, theirs.button(t.bar.discard));
  await theirs.confirm(t.discardConfirm.action);
  await expect(theirs.said(t.said.discarded)).toBeVisible();
  await elsewhere!.context.close();

  expect(kept, "the stored draft is the second window's").toBe(`Ikkinchi oyna ${RUN}`);
  expect(asked, "the first window is asked").toBe(true);
});

// --- administrator: a docs page ----------------------------------------------------------------

/** The docs page of the run: one section for every run, a page per run. */
const docs = {
  id: "",
  section: { title: "E2E sinov sahifalari", slug: "e2e-sinov" },
  uz: { title: `E2E sahifa ${RUN}`, slug: `sahifa-${RUN}`, word: `sozuz${RUN}` },
  ru: { title: `E2E страница ${RUN}`, slug: `stranitsa-${RUN}`, word: `slovoru${RUN}` },
  renamed: `sahifa-${RUN}-yangi`,
};
const docsPath = (locale: Locale, slug: string) => `/${locale}/docs/${docs.section.slug}/${slug}`;
const reading = (page: Page) => page.locator("main[data-reading-page]");

test("admin: a docs page is written and published; readers get it at /uz, /ru and /en, and the search finds it", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const page = await administrator(browser);
  await speak(page, "uz");
  const t = ADMIN_T.uz.contentEditor;
  const d = t.docs;
  const main = page.getByRole("main");
  const node = (name: string) => main.getByRole("group", { name, exact: true });
  const said = (text: string) => main.getByRole("status").filter({ hasText: text });

  // The section of these tests: made by the first run, with its Uzbek name and slug.
  await page.goto(`${ADMIN}/content/docs`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(d.title);
  if ((await node(docs.section.title).count()) === 0) {
    await click(page, main.getByRole("button", { name: d.addSection, exact: true }).first());
    await expect(said(d.said.sectionAdded)).toBeVisible();
    const unnamed = node(d.unnamed).last();
    const names = unnamed.getByRole("form", { name: fill(d.nameOf, { language: MENU.uz }) });
    if ((await names.count()) === 0) {
      await click(page, unnamed.getByRole("button", { name: d.names, exact: true }));
    }
    await field(names, fill(d.nameTitle, { language: MENU.uz })).fill(docs.section.title);
    await field(names, fill(d.nameSlug, { language: MENU.uz })).fill(docs.section.slug);
    await click(page, names.getByRole("button", { name: d.saveName, exact: true }));
    await expect(said(fill(d.said.named, { language: MENU.uz }))).toBeVisible();
  }
  await expect(node(docs.section.title)).toBeVisible();

  // A page in it: Uzbek first, with its own slug.
  await click(
    page,
    node(docs.section.title).getByRole("button", {
      name: `${d.addPage}: ${docs.section.title}`,
      exact: true,
    }),
  );
  await page.waitForURL(new RegExp(`/content/docs/${UUID}\\?lang=uz$`));
  docs.id = new RegExp(`/content/docs/(${UUID})`).exec(page.url())?.[1] ?? "";
  const { p, add, title, publish, state, ...ui } = editor(page);
  await title.fill(docs.uz.title);
  await field(main, t.fields.slug).fill(docs.uz.slug);
  await expect(main.getByTestId("doc-path")).toHaveText(docsPath("uz", docs.uz.slug));
  await field(await add("richText"), p.fields.text).fill(`Oʻzbekcha matn ${docs.uz.word}.`);

  // Until it is published nobody gets it, by its address or from the search.
  const reader = await browser.newPage({ baseURL: WEB });
  await ui.save();
  await expect(ui.said(t.said.saved)).toBeVisible();
  expect((await reader.goto(`${WEB}${docsPath("uz", docs.uz.slug)}`))?.status()).toBe(404);
  await publish();
  await expect(ui.said(fill(t.said.published, { number: 1 }))).toBeVisible();
  await expect(state).toHaveText(t.state.published);

  // Russian with its own title and slug; English is not written.
  await click(page, ui.language("ru"));
  await page.waitForURL(`${ADMIN}/content/docs/${docs.id}?lang=ru`);
  await expect(main.getByTestId("fallback-hint")).toBeVisible();
  await title.fill(docs.ru.title);
  await field(main, t.fields.slug).fill(docs.ru.slug);
  await expect(main.getByTestId("doc-path")).toHaveText(docsPath("ru", docs.ru.slug));
  await field(await add("richText"), p.fields.text).fill(`Русский текст ${docs.ru.word}.`);
  await publish();
  await expect(ui.said(fill(t.said.published, { number: 1 }))).toBeVisible();

  // Readers, signed out: each language at its own address.
  expect((await reader.goto(`${WEB}${docsPath("uz", docs.uz.slug)}`))?.status()).toBe(200);
  await expect(reader.locator("html")).toHaveAttribute("lang", "uz");
  await expect(reader.getByRole("heading", { level: 1 })).toHaveText(docs.uz.title);
  await expect(reading(reader)).toContainText(docs.uz.word);
  await expect(reading(reader).getByText(WEB_T.uz.reading.fallback)).toHaveCount(0);
  await expect(
    reader.getByRole("navigation", { name: WEB_T.uz.docs.root }).locator('[aria-current="page"]'),
  ).toHaveText(docs.uz.title);

  expect((await reader.goto(`${WEB}${docsPath("ru", docs.ru.slug)}`))?.status()).toBe(200);
  await expect(reader.locator("html")).toHaveAttribute("lang", "ru");
  await expect(reader.getByRole("heading", { level: 1 })).toHaveText(docs.ru.title);
  await expect(reading(reader)).toContainText(docs.ru.word);
  // The Uzbek address under /ru leads to the Russian one.
  const other = await reader.request.get(`${WEB}${docsPath("ru", docs.uz.slug)}`, {
    maxRedirects: 0,
  });
  expect(other.status()).toBe(308);
  expect(other.headers().location).toBe(docsPath("ru", docs.ru.slug));

  // English has no text: the Uzbek one at the Uzbek address, marked as such.
  expect((await reader.goto(`${WEB}${docsPath("en", docs.uz.slug)}`))?.status()).toBe(200);
  await expect(reader.locator("html")).toHaveAttribute("lang", "en");
  await expect(reader.getByRole("heading", { level: 1 })).toHaveText(docs.uz.title);
  await expect(reading(reader).getByText(WEB_T.en.reading.fallback)).toBeVisible();
  await expect(reading(reader).locator("[data-reading]")).toHaveAttribute("lang", "uz");

  // The search is the server's: a word of the text finds the page, in the text's language.
  await reader.goto(`${WEB}/uz/docs`);
  const search = reader.getByRole("searchbox", { name: WEB_T.uz.docs.searchLabel });
  await search.fill(docs.uz.word);
  await search.press("Enter");
  await reader.waitForURL(`${WEB}/uz/docs/search?q=${docs.uz.word}`);
  const found = (locale: Locale) =>
    reader.getByRole("list", { name: WEB_T[locale].docs.search.results }).getByRole("listitem");
  await expect(found("uz")).toHaveCount(1);
  await expect(found("uz").getByRole("link", { name: docs.uz.title })).toHaveAttribute(
    "href",
    docsPath("uz", docs.uz.slug),
  );
  await expect(found("uz")).toContainText(docs.section.title);
  await reader.goto(`${WEB}/ru/docs/search?q=${docs.ru.word}`);
  await expect(found("ru").getByRole("link", { name: docs.ru.title })).toHaveAttribute(
    "href",
    docsPath("ru", docs.ru.slug),
  );
  await reader.goto(`${WEB}/uz/docs/search?q=${docs.ru.word}`);
  await expect(reader.locator("main [role=status]")).toHaveText(WEB_T.uz.docs.search.none);
  await reader.close();
});

test("admin: a docs page's slug is renamed and the old address redirects for good", async ({
  browser,
  request,
}) => {
  const page = await administrator(browser);
  await speak(page, "uz");
  const t = ADMIN_T.uz.contentEditor;
  const main = page.getByRole("main");
  await page.goto(`${ADMIN}/content/docs/${docs.id}?lang=uz`);
  const { publish, said } = editor(page);
  await expect(field(main, t.fields.slug)).toHaveValue(docs.uz.slug);
  await field(main, t.fields.slug).fill(docs.renamed);
  await publish();
  await expect(said(fill(t.said.published, { number: 2 }))).toBeVisible();

  const old = await request.get(`${WEB}${docsPath("uz", docs.uz.slug)}`, { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toBe(docsPath("uz", docs.renamed));
  // English had the Uzbek address, so its old one moves as well; Russian keeps its own.
  const english = await request.get(`${WEB}${docsPath("en", docs.uz.slug)}`, { maxRedirects: 0 });
  expect(english.headers().location).toBe(docsPath("en", docs.renamed));
  const russian = await request.get(`${WEB}${docsPath("ru", docs.ru.slug)}`, { maxRedirects: 0 });
  expect(russian.status()).toBe(200);

  const reader = await page.context().browser()!.newPage({ baseURL: WEB });
  await reader.goto(`${WEB}${docsPath("uz", docs.uz.slug)}`);
  await expect(reader).toHaveURL(`${WEB}${docsPath("uz", docs.renamed)}`);
  await expect(reader.getByRole("heading", { level: 1 })).toHaveText(docs.uz.title);
  await reader.close();

  // The API names the new address and sends no redirect itself; every address is kept.
  const answer = await request.get(`${API.url}/api/v1/docs/page`, {
    headers: { host: API.host, "accept-language": "uz" },
    params: { path: `${docs.section.slug}/${docs.uz.slug}` },
  });
  expect(answer.status()).toBe(200);
  expect(((await answer.json()) as { redirectTo?: string }).redirectTo).toContain(docs.renamed);
  expect(
    sql(
      `SELECT path, current FROM catalog.doc_paths
       WHERE node_id = '${docs.id}' AND locale = 'uz' ORDER BY created_at;`,
    ),
  ).toEqual([
    [`${docs.section.slug}/${docs.uz.slug}`, "f"],
    [`${docs.section.slug}/${docs.renamed}`, "t"],
  ]);
});

// --- visual lessons ----------------------------------------------------------------------------

/** The files of `content/visual`: an administrator imports each as a draft. */
const VISUAL_FILES = [
  "network-policy",
  "pod-security-admission",
  "rbac-who-can-do-what",
  "service-to-pod-traffic",
] as const;
type VisualFile = {
  slug: string;
  data: { title: Record<Locale, string>; steps: { title: Record<Locale, string> }[] };
};
const visualSource = (slug: string) =>
  readFileSync(join(CONTENT, "visual", `${slug}.yaml`), "utf8");
const visualFile = (slug: string) => load(visualSource(slug)) as VisualFile;

/** The visual lessons of the run: a copy of a file under its own slug, and the teacher's. */
const visuals = {
  copy: { id: "", slug: `e2e-np-${RUN}`, file: visualFile("network-policy") },
  teacher: {
    id: "",
    slug: `e2e-t-${RUN}`,
    title: `E2E vizual ${RUN}`,
    lesson: { id: "", slug: "", title: `E2E vizual dars ${RUN}` },
  },
};
const player = (page: Page) => page.locator("[data-visual-player]").first();
const pills = (page: Page) => player(page).getByRole("navigation").getByRole("listitem");
const stepOf = (page: Page) => player(page).getAttribute("data-step").then(Number);

test("admin: the four visual lesson files are imported on the page and stay drafts; a copy under its own slug is published", async ({
  browser,
  request,
}) => {
  test.setTimeout(300_000);
  const page = await administrator(browser);
  await speak(page, "uz");
  const e = visualEditor(page, ADMIN_T.uz.visuals);
  const { t } = e;
  const list = `${ADMIN}/content/visual`;
  const importFile = async (source: string) => {
    await page.goto(list);
    await e.main.getByLabel(t.import.source).fill(source);
    await click(page, e.button(t.import.action));
  };

  // What is not a file of this kind is refused in place.
  await importFile("slug: [not a file");
  await expect(e.main.locator("#visual-import").locator("..").getByRole("alert")).toBeVisible();

  for (const slug of VISUAL_FILES) {
    const file = visualFile(slug);
    await importFile(visualSource(slug));
    await page.waitForURL(new RegExp(`/content/visual/${UUID}$`));
    await expect(e.state).toHaveText(t.editor.state.draft);
    await expect(e.main.getByRole("heading", { level: 1 })).toContainText(file.data.title.uz);
    await expect(e.timeline).toHaveCount(file.data.steps.length);
    await expect(e.field("/steps/0/title")).toHaveValue(file.data.steps[0]!.title.uz);
    // The preview is the readers' player; the other languages are a button away.
    await click(page, e.language("ru"));
    await expect(e.field("/steps/0/title")).toHaveValue(file.data.steps[0]!.title.ru);
    await click(page, e.language("en"));
    await expect(e.field("/title")).toHaveValue(file.data.title.en);
    await expect(e.root.locator("[data-preview] [data-step-panel]")).toContainText(
      file.data.steps[0]!.title.en,
    );
    await e.press(t.editor.validate);
    expect(
      await e.problems.evaluateAll((all) =>
        all.map((one) => `${one.getAttribute("data-problem")}: ${one.textContent}`),
      ),
      slug,
    ).toEqual([]);
  }
  await page.goto(list);
  for (const slug of VISUAL_FILES) {
    const row = e.main.getByRole("row").filter({ hasText: slug });
    await expect(row.locator("[data-state=draft]")).toContainText(t.editor.state.draft);
    await expect(row.locator("[data-language][data-present=true]")).toHaveCount(3);
    // A draft is nobody's to read.
    expect((await request.get(`${WEB}/uz/visual/${slug}`)).status()).toBe(404);
    const answer = await request.get(`${API.url}/api/v1/visual-lessons/${slug}`, {
      headers: { host: API.host },
    });
    expect(answer.status()).toBe(404);
  }

  // The same document under the run's slug: imported as JSON, then published.
  const { copy } = visuals;
  await importFile(JSON.stringify({ slug: copy.slug, data: copy.file.data }));
  await page.waitForURL(new RegExp(`/content/visual/${UUID}$`));
  copy.id = new RegExp(`/content/visual/(${UUID})`).exec(page.url())?.[1] ?? "";
  await expect(e.state).toHaveText(t.editor.state.draft);
  // A visual lesson is published from review: sent first, also by an administrator.
  await expect(e.button(t.editor.publish)).toHaveCount(0);
  await e.press(t.editor.submit);
  await expect(e.state).toHaveText(t.editor.state.submitted);
  await click(page, e.button(t.editor.publish));
  await e.confirm("publishConfirm");
  await expect(e.said).toContainText(t.editor.published);
  await expect(e.state).toHaveText(t.editor.state.published);
  await expect(e.main.getByRole("table")).toContainText(fill(t.history.revision, { number: 1 }));
  // Published, but no public text shows it yet: its own page is still not found.
  expect((await request.get(`${WEB}/uz/visual/${copy.slug}`)).status()).toBe(404);

  // The docs page of the run shows it, and with that it has a page of its own.
  await page.goto(`${ADMIN}/content/docs/${docs.id}?lang=uz`);
  const text = editor(page);
  await field(await text.add("visual"), text.p.fields.visual).selectOption(copy.id);
  await text.publish();
  await expect(text.said(fill(text.t.said.published, { number: 3 }))).toBeVisible();

  const reader = await browser.newPage({ baseURL: WEB });
  await reader.goto(`${WEB}${docsPath("uz", docs.renamed)}`);
  const embed = reader.locator(`[data-block="visual"] [data-visual-embed="${copy.slug}"]`);
  await expect(embed.getByRole("heading", { name: copy.file.data.title.uz })).toBeVisible();
  await expect(embed.getByRole("img")).toBeVisible();
  await expect(embed.getByRole("link", { name: WEB_T.uz.visual.open })).toHaveAttribute(
    "href",
    `/uz/visual/${copy.slug}`,
  );
  // Its page in the three languages; a reader without an account steps to the end with the
  // keyboard and nothing is counted.
  const steps = copy.file.data.steps;
  for (const locale of LOCALES) {
    expect((await reader.goto(`${WEB}/${locale}/visual/${copy.slug}`))?.status()).toBe(200);
    await expect(reader.locator("html")).toHaveAttribute("lang", locale);
    await expect(
      reader.getByRole("heading", { level: 1, name: copy.file.data.title[locale] }),
    ).toBeVisible();
    await expect(player(reader).locator("[data-step-panel]").getByRole("heading")).toHaveText(
      steps[0]!.title[locale],
    );
    await pills(reader).nth(0).getByRole("button").focus();
    for (let step = 1; step < steps.length; step += 1) {
      await reader.keyboard.press("ArrowRight");
      expect(await stepOf(reader)).toBe(step);
    }
    await expect(player(reader).locator("[data-step-panel]").getByRole("heading")).toHaveText(
      steps.at(-1)!.title[locale],
    );
    await expect(player(reader).locator("[data-completed]")).toHaveCount(0);
  }
  await reader.close();
  expect(
    sql(
      `SELECT r.state, r.number FROM catalog.visual_revisions r
       JOIN catalog.visual_lessons v ON v.id = r.visual_id WHERE v.slug = '${copy.slug}';`,
    ),
  ).toEqual([["published", "1"]]);
});

// --- teacher -----------------------------------------------------------------------------------

const teachLesson = (locale: Locale, lesson: string, language: Locale = "uz") =>
  `${WEB}/${locale}/teach/content/lessons/${lesson}?lang=${language}`;
/** What the teacher writes, and what comes back from the review. */
const taught = {
  added: `Oʻqituvchi qoʻshgan matn ${RUN}.`,
  alt: `Oʻqituvchi rasmi ${RUN}`,
  note: `Rasmga manba qoʻshing (${RUN}).`,
  draft: { id: "", slug: `qoralama-${RUN}`, title: `E2E qoralama dars ${RUN}` },
};
const MIB = 1024 * 1024;

test("teacher: /teach and its pages open in uz, ru and en, with the course an administrator gave", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const page = await teacherOnWeb(browser);
  for (const locale of LOCALES) {
    const t = WEB_T[locale].teach;
    expect((await page.goto(`${WEB}/${locale}/teach`))?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();
    await expect(page.getByText(t.onlyTeachers)).toHaveCount(0);
    await expect(
      page.getByRole("main").getByRole("heading", { name: t.home.drafts.title }),
    ).toBeVisible();

    await page.goto(`${WEB}/${locale}/teach/content`);
    await expect(page.getByRole("heading", { level: 1, name: t.content.title })).toBeVisible();
    const course = page.getByTestId("content-course").filter({ hasText: made.course.title });
    await expect(course).toHaveCount(1);
    // The lesson by its title in the page's language, else by the Uzbek one.
    await expect(course.getByTestId("content-lesson").first()).toContainText(
      locale === "ru" ? made.lesson.title.ru : made.lesson.title.uz,
    );
    // Only the courses the teacher was given: none of the seeded or imported ones.
    await expect(
      page.getByTestId("content-course").filter({ hasText: IMPORTED.title }),
    ).toHaveCount(0);

    await page.goto(`${WEB}/${locale}/teach/profile`);
    await expect(page.getByRole("heading", { level: 1, name: t.profile.title })).toBeVisible();
  }
});

test("teacher: edits a lesson of an own course with a 1.5 MiB image and submits it; cannot publish, cannot touch another course", async ({
  browser,
  request,
}) => {
  test.setTimeout(240_000);
  const page = await teacherOnWeb(browser);
  const { t, b, main, blocks, bar, title, save, said, state, ...ui } = lessonEditor(page);
  const s = WEB_T.uz.teach.state;

  await page.goto(teachLesson("uz", made.lesson.id));
  await expect(state).toHaveText(s.published);
  await expect(title).toHaveValue(made.lesson.title.uz);
  // The teacher's bar has no "Publish": that is the administrator's. Nothing to throw away
  // either, while the text has no draft.
  await expect(bar.getByRole("button")).toHaveText([t.bar.preview, t.bar.save, t.bar.submit]);

  // A paragraph and a picture over the 1 MB a Server Action takes unless the app says otherwise.
  await ui.addText(taught.added);
  await main.getByLabel(b.blocks.addType).last().selectOption("image");
  await click(page, main.getByRole("button", { name: b.blocks.add, exact: true }).last());
  const image = blocks.last();
  const picture = png(740, true);
  expect(picture.length).toBeGreaterThan(1.5 * MIB);
  expect(picture.length).toBeLessThan(2 * MIB);
  await image
    .locator('input[type="file"]')
    .setInputFiles({ name: "rasm.png", mimeType: "image/png", buffer: picture });
  await expect(image.locator("img")).toBeVisible({ timeout: 30_000 });
  await expect(image.getByText(b.image.tooLarge)).toHaveCount(0);
  await field(image, b.fields.alt).fill(taught.alt);
  await save();
  await expect(said(t.said.saved)).toBeVisible();
  await expect(state).toHaveText(s.draft);
  await expect(bar.getByRole("button")).toHaveText([
    t.bar.preview,
    t.bar.save,
    t.bar.submit,
    t.bar.discard,
  ]);
  await page.reload();
  // The stored picture is served whole.
  const stored = blocks.last().locator("img");
  await expect(stored).toBeVisible();
  await expect.poll(() => stored.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(740);

  // Sent: the page shows the text read-only until an administrator answers.
  await click(page, ui.button(t.bar.submit));
  await expect(main.getByTestId("submitted-note")).toBeVisible();
  await expect(state).toHaveText(s.submitted);
  await expect(bar).toHaveCount(0);
  await expect(main.getByText(taught.added)).toBeVisible();

  // A new lesson of the course starts as an Uzbek draft, and stays one in this run.
  await page.goto(`${WEB}/uz/teach/content`);
  const c = WEB_T.uz.teach.content;
  await click(
    page,
    page.getByRole("main").getByRole("link", {
      name: fill(c.newLessonIn, { title: made.course.title }),
    }),
  );
  await page.waitForURL((url) => url.pathname === "/uz/teach/content/lessons/new");
  await page.getByRole("main").getByLabel(c.create.name).fill(taught.draft.title);
  await page.getByRole("main").getByLabel(c.create.slug).fill(taught.draft.slug);
  await click(
    page,
    page.getByRole("main").getByRole("button", { name: c.create.submit, exact: true }),
  );
  await page.waitForURL(new RegExp(`/teach/content/lessons/${UUID}$`));
  taught.draft.id = new RegExp(`/lessons/(${UUID})`).exec(page.url())?.[1] ?? "";
  await expect(title).toHaveValue(taught.draft.title);
  await expect(state).toHaveText(s.draft);

  // The API under the pages, as this teacher.
  const token = await accessToken(page, request);
  const as = api(request, token);
  const own = `/teach/content/lessons/${made.lesson.id}/uz`;
  expect((await as.get(own)).status()).toBe(200);
  // Sent for review, the text takes no change of the teacher's.
  const again = await as.send("PUT", `${own}/draft`, { title: "API", blocks: [] });
  expect(again.status()).toBe(409);
  expect(((await again.json()) as { code: string }).code).toBe("submitted");
  // No route of the teacher's publishes, and the administrator's refuses the teacher.
  expect([404, 405]).toContain((await as.send("POST", `${own}/publish`)).status());
  for (const path of [
    `/admin/content/lessons/${made.lesson.id}/uz/publish`,
    `/admin/content/lessons/${taught.draft.id}/uz/publish`,
  ]) {
    expect((await as.send("POST", path)).status(), path).toBe(403);
  }
  expect((await as.get(`/admin/content/lessons/${made.lesson.id}/uz`)).status()).toBe(403);
  expect((await as.get("/admin/content/review")).status()).toBe(403);

  // A lesson of a course the teacher does not teach is not found, on the page and in the API.
  const [[foreignCourse, foreign]] = sql(
    `SELECT l.course_id, l.id FROM catalog.lessons l JOIN catalog.courses c ON c.id = l.course_id
     WHERE c.slug = 'namuna-kurs-1' AND l.kind = 'text' LIMIT 1;`,
  ) as [[string, string]];
  expect((await page.goto(teachLesson("uz", foreign)))?.status()).toBe(404);
  expect(
    (await page.goto(`${WEB}/uz/teach/content/lessons/new?course=${foreignCourse}`))?.status(),
  ).toBe(404);
  const theirs = `/teach/content/lessons/${foreign}/uz`;
  expect((await as.get(theirs)).status()).toBe(404);
  expect((await as.send("PUT", `${theirs}/draft`, { title: "API", blocks: [] })).status()).toBe(
    404,
  );
  expect((await as.send("POST", `${theirs}/submit`)).status()).toBe(404);
  expect(
    (
      await as.send("POST", `/teach/content/courses/${foreignCourse}/lessons`, {
        moduleId: foreignCourse,
        title: "API",
        kind: "text",
      })
    ).status(),
  ).toBe(404);
  expect(
    sql(
      `SELECT count(*) FROM catalog.content_revisions
       WHERE owner_id = '${foreign}' AND state IN ('draft', 'submitted');`,
    ),
  ).toEqual([["0"]]);
});

test("teacher: makes a visual lesson, submits it, and adds a lesson of the course that shows it", async ({
  browser,
  request,
}) => {
  test.setTimeout(240_000);
  const page = await teacherOnWeb(browser);
  const e = visualEditor(page, WEB_T.uz.visualEditor);
  const { t } = e;
  const own = visuals.teacher;

  await page.goto(`${WEB}/uz/teach/content`);
  await click(
    page,
    e.main.getByRole("link", { name: WEB_T.uz.teach.content.visual.create, exact: true }),
  );
  await page.waitForURL(`${WEB}/uz/teach/content/visual/new`);
  // A slug somebody else's visual lesson has is refused; the run's own opens the editor.
  const slug = e.main.locator('input[name="slug"]');
  await slug.fill("network-policy");
  await click(page, e.button(t.create.action));
  await expect(e.main.getByRole("alert").filter({ hasText: t.errors["slug-taken"] })).toBeVisible();
  await slug.fill(own.slug);
  await click(page, e.button(t.create.action));
  await page.waitForURL(new RegExp(`/teach/content/visual/${UUID}$`));
  own.id = new RegExp(`/visual/(${UUID})`).exec(page.url())?.[1] ?? "";
  await expect(e.state).toHaveText(t.editor.state.missing);
  // The administrator's controls are not on a teacher's page.
  for (const name of [t.editor.publish, t.editor.return]) {
    await expect(e.button(name)).toHaveCount(0);
  }
  await expect(e.main.locator("#visual-import, #visual-import-title")).toHaveCount(0);

  // Two nodes, a link between them, and two steps with their texts.
  await e.field("/title").fill(own.title);
  await e.field("/summary").fill("Ikki tugun va ular orasidagi yoʻl.");
  await click(page, e.button(t.scene.addNode));
  await e.root.getByLabel(t.scene.nodeKind).selectOption("database");
  await click(page, e.button(t.scene.addNode));
  await expect(e.nodes).toHaveCount(2);
  // Apart from each other, so that the link's mark is not under a node.
  await e.node("database-1").focus();
  for (const key of ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowRight"]) {
    await page.keyboard.press(key);
  }
  await expect(e.node("database-1")).toHaveAttribute("data-x", "3");
  await e.mode("link");
  await click(page, e.node("pod-1"));
  await click(page, e.node("database-1"));
  await expect(e.link("pod-1-database-1-1")).toHaveCount(1);
  await expect(e.timeline).toHaveCount(2);
  await writeStep(e, 0, "Birinchi qadam");
  await click(page, e.timeline.nth(1));
  await writeStep(e, 1, "Ikkinchi qadam");
  await e.mode("states");
  await click(page, e.link("pod-1-database-1-1"));
  await expect(e.link("pod-1-database-1-1")).toHaveAttribute("data-state", "ok");
  await e.press(t.editor.validate);
  expect(
    await e.problems.evaluateAll((all) => all.map((p) => p.getAttribute("data-problem"))),
  ).toEqual([]);
  await e.press(t.editor.saveDraft);
  await expect(e.said).toContainText(t.editor.saved);
  await expect(e.state).toHaveText(t.editor.state.draft);
  await e.press(t.editor.submit);
  await expect(e.said).toContainText(t.editor.submitted);
  await expect(e.state).toHaveText(t.editor.state.submitted);

  // A lesson of that kind in the teacher's course, sent for review as well.
  const c = WEB_T.uz.teach.content.create;
  await page.goto(`${WEB}/uz/teach/content/lessons/new?course=${made.course.id}`);
  await e.main.getByLabel(c.name).fill(own.lesson.title);
  await field(e.main, c.kind).selectOption("visual");
  await e.main.locator('select[name="visualId"]').selectOption(own.id);
  await click(page, e.main.getByRole("button", { name: c.submit, exact: true }));
  await page.waitForURL(new RegExp(`/teach/content/lessons/${UUID}$`));
  own.lesson.id = new RegExp(`/lessons/(${UUID})`).exec(page.url())?.[1] ?? "";
  const text = lessonEditor(page);
  await expect(text.title).toHaveValue(own.lesson.title);
  await click(page, text.button(text.t.bar.submit));
  await expect(text.main.getByTestId("submitted-note")).toBeVisible();
  await expect(text.state).toHaveText(WEB_T.uz.teach.state.submitted);
  [[own.lesson.slug]] = sql(
    `SELECT slug FROM catalog.lessons WHERE id = '${own.lesson.id}' AND kind = 'visual'
     AND visual_id = '${own.id}';`,
  ) as [[string]];

  // The teacher's API has no publish, return or import for visual lessons either.
  const as = api(request, await accessToken(page, request));
  expect((await as.get(`/teach/visual-lessons/${own.id}`)).status()).toBe(200);
  for (const action of ["publish", "return"]) {
    const path = `/visual-lessons/${own.id}/${action}`;
    expect([404, 405]).toContain((await as.send("POST", `/teach${path}`)).status());
    expect((await as.send("POST", `/admin${path}`)).status()).toBe(403);
  }
  expect([404, 405]).toContain(
    (await as.send("POST", "/teach/visual-lessons/import", { source: "slug: x" })).status(),
  );
  // Somebody else's visual lesson is not the teacher's to open.
  expect((await as.get(`/teach/visual-lessons/${visuals.copy.id}`)).status()).toBe(404);
  expect((await page.goto(`${WEB}/uz/teach/content/visual/${visuals.copy.id}`))?.status()).toBe(
    404,
  );
});

test("admin: the review queue has what the teacher sent; one text is returned with a note, the visual lesson is published", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const page = await administrator(browser);
  await speak(page, "uz");
  const t = ADMIN_T.uz.contentEditor;
  const main = page.getByRole("main");
  const rows = main.locator("tbody tr");
  const { said, dialog, confirm, publish, ...ui } = editor(page);

  await page.goto(`${ADMIN}/content/review`);
  const edited = rows.filter({ hasText: made.lesson.title.uz });
  await expect(edited).toContainText(t.queue.kinds.lesson);
  await expect(edited).toContainText(made.course.title);
  await expect(rows.filter({ hasText: visuals.teacher.lesson.title })).toContainText(t.queue.first);
  // A draft that was not sent is not in the queue.
  await expect(rows.filter({ hasText: taught.draft.title })).toHaveCount(0);
  const waiting = main
    .locator("[data-visual-review] li")
    .filter({ hasText: visuals.teacher.title });
  await expect(waiting).toHaveCount(1);

  // The edited lesson: what readers have and what was sent, side by side; returned with a note.
  await click(page, edited.getByRole("link", { name: made.lesson.title.uz }));
  await page.waitForURL((url) => url.searchParams.get("review") === "1");
  const review = main.getByRole("region", { name: t.review.title, exact: true });
  await expect(
    review.getByRole("region", { name: fill(t.review.published, { number: 4 }) }),
  ).toContainText(made.lesson.first);
  const sent = review.getByRole("region", { name: t.review.submitted });
  await expect(sent).toContainText(taught.added);
  await expect(sent.getByRole("img", { name: taught.alt })).toBeVisible();
  await click(page, ui.button(t.bar.return));
  await dialog.getByLabel(t.returnDialog.note).fill(taught.note);
  await confirm(t.returnDialog.action);
  await expect(said(t.said.returned)).toBeVisible();
  await expect(main.getByTestId("review-note")).toContainText(taught.note);

  // The visual lesson is published, and then the lesson that shows it.
  await page.goto(`${ADMIN}/content/review`);
  await expect(rows.filter({ hasText: made.lesson.title.uz })).toHaveCount(0);
  await click(page, waiting.getByRole("link", { name: visuals.teacher.title }));
  await page.waitForURL(`${ADMIN}/content/visual/${visuals.teacher.id}`);
  const e = visualEditor(page, ADMIN_T.uz.visuals);
  await expect(e.state).toHaveText(e.t.editor.state.submitted);
  await click(page, e.button(e.t.editor.publish));
  await e.confirm("publishConfirm");
  await expect(e.said).toContainText(e.t.editor.published);
  await expect(e.state).toHaveText(e.t.editor.state.published);

  await page.goto(`${ADMIN}/content/review`);
  await click(
    page,
    rows
      .filter({ hasText: visuals.teacher.lesson.title })
      .getByRole("link", { name: visuals.teacher.lesson.title }),
  );
  await page.waitForURL((url) => url.searchParams.get("review") === "1");
  await publish();
  await expect(said(fill(t.said.published, { number: 1 }))).toBeVisible();
  await page.goto(`${ADMIN}/content/review`);
  await expect(rows.filter({ hasText: visuals.teacher.lesson.title })).toHaveCount(0);
  await expect(
    main.locator("[data-visual-review] li").filter({ hasText: visuals.teacher.title }),
  ).toHaveCount(0);

  // The teacher finds the note on the home page and in the editor, and the visual lesson out.
  const teacher = await teacherOnWeb(browser);
  const w = WEB_T.uz.teach;
  await teacher.goto(`${WEB}/uz/teach`);
  const returned = teacher.getByTestId("teach-draft").filter({ hasText: made.lesson.title.uz });
  await expect(returned).toContainText(w.state.returned);
  await expect(returned).toContainText(taught.note);
  await teacher.goto(teachLesson("uz", made.lesson.id));
  await expect(teacher.getByTestId("content-state")).toHaveText(w.state.returned);
  await expect(teacher.getByTestId("review-note")).toContainText(taught.note);
  await teacher.goto(`${WEB}/uz/teach/content`);
  await expect(
    teacher.getByRole("main").getByRole("row").filter({ hasText: visuals.teacher.slug }),
  ).toContainText(w.state.published);
  expect(
    sql(
      `SELECT state, review_note FROM catalog.content_revisions
       WHERE owner_id = '${made.lesson.id}' AND locale = 'uz' AND state <> 'superseded'
       ORDER BY state;`,
    ),
  ).toEqual([
    ["draft", taught.note],
    ["published", ""],
  ]);
});

test("teacher: the public page is off until asked for, takes a 1.5 MiB photo, and is gone when an administrator hides it", async ({
  browser,
  request,
}) => {
  test.setTimeout(240_000);
  const page = await teacherOnWeb(browser);
  const admin = await administrator(browser);
  await speak(admin, "uz");
  const t = WEB_T.uz.teach.profile;
  const a = ADMIN_T.uz.user.teacherPage;
  const [[id, name]] = sql(
    `SELECT id, display_name FROM accounts.profiles WHERE email = '${TEACHER_LOGIN}';`,
  ) as [[string, string]];
  const slug = "e2e-ustoz";
  const address = (locale: Locale) => `${WEB}/${locale}/teachers/${slug}`;
  const main = page.getByRole("main");
  const save = () => click(page, main.getByRole("button", { name: t.save, exact: true }));
  const shown = main.getByLabel(t.public);
  const adminMain = admin.getByRole("main");

  // A profile nobody touched is not public and not hidden: the columns' defaults.
  expect(
    sql(
      `SELECT column_name, column_default FROM information_schema.columns
       WHERE table_schema = 'accounts' AND table_name = 'teacher_profiles'
       AND column_name IN ('public', 'hidden_by_admin') ORDER BY column_name;`,
    ),
  ).toEqual([
    ["hidden_by_admin", "false"],
    ["public", "false"],
  ]);
  // An earlier run ends with the page hidden: the administrator lets it be shown again.
  await admin.goto(`${ADMIN}/users/${id}`);
  await expect(adminMain.getByRole("heading", { name: a.title })).toBeVisible();
  const [before] = sql(
    `SELECT hidden_by_admin FROM accounts.teacher_profiles WHERE user_id = '${id}';`,
  );
  if (before?.[0] === "t") {
    await click(admin, adminMain.getByRole("button", { name: a.show, exact: true }));
    await expect(admin.getByText(a.shown, { exact: true }).first()).toBeVisible();
  }

  // Off: an address, a text and a photo are saved, and nobody gets the page.
  await page.goto(`${WEB}/uz/teach/profile`);
  await expect(page.getByTestId("profile-hidden")).toHaveCount(0);
  await main.getByLabel(t.slug).fill(slug);
  await shown.uncheck();
  const photo = png(740, true);
  expect(photo.length).toBeGreaterThan(1.5 * MIB);
  await main
    .getByTestId("profile-photo-file")
    .setInputFiles({ name: "men.png", mimeType: "image/png", buffer: photo });
  await expect(main.getByText(t.photoUploaded)).toBeVisible({ timeout: 30_000 });
  await expect(main.getByText(t.photoTooLarge)).toHaveCount(0);
  await main.getByLabel(new RegExp(MENU.uz)).fill(`Oʻqituvchi haqida ${RUN}.\nIkkinchi qator.`);
  await main.getByLabel(new RegExp(MENU.ru)).fill("");
  await save();
  await expect(main.getByText(t.saved)).toBeVisible();
  await expect(main.getByTestId("profile-address")).toContainText(`/teachers/${slug}`);
  await expect(main.getByTestId("profile-address")).toContainText(t.notShown);
  for (const locale of LOCALES) {
    expect((await request.get(address(locale))).status()).toBe(404);
  }
  const hidden = await request.get(`${API.url}/api/v1/teachers/${slug}`, {
    headers: { host: API.host },
  });
  expect(hidden.status()).toBe(404);

  // Asked for: the page is there for everybody, in the three languages.
  await shown.check();
  await save();
  await expect(main.getByText(t.saved)).toBeVisible();
  await expect(
    main.getByTestId("profile-address").getByRole("link", { name: t.view }),
  ).toBeVisible();
  const reader = await browser.newPage({ baseURL: WEB });
  for (const locale of LOCALES) {
    expect((await reader.goto(address(locale)))?.status()).toBe(200);
    await expect(reader.locator("html")).toHaveAttribute("lang", locale);
    await expect(reader.getByRole("heading", { level: 1 })).toContainText(name);
    await expect(reader.getByTestId("teacher-bio")).toContainText(`Oʻqituvchi haqida ${RUN}.`);
    // Written in Uzbek only: the other languages say so and mark the text's language.
    await expect(reader.getByTestId("bio-fallback")).toHaveCount(locale === "uz" ? 0 : 1);
    if (locale !== "uz")
      await expect(reader.getByTestId("teacher-bio")).toHaveAttribute("lang", "uz");
    const picture = reader.getByRole("main").locator("img");
    await expect(picture).toHaveCount(1);
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    // The course of the run, which this teacher teaches and is published.
    await expect(reader.getByRole("link", { name: made.course.title })).toBeVisible();
  }

  // Hidden by an administrator: gone for everybody whatever the teacher chose, and the teacher is told.
  await click(admin, adminMain.getByRole("button", { name: a.hide, exact: true }));
  const dialog = admin.getByRole("dialog");
  await click(admin, dialog.getByRole("button", { name: a.hide, exact: true }));
  await expect(admin.getByText(a.hidden, { exact: true }).first()).toBeVisible();
  for (const locale of LOCALES) {
    expect((await reader.goto(address(locale)))?.status()).toBe(404);
  }
  await reader.close();
  await page.goto(`${WEB}/uz/teach/profile`);
  await expect(page.getByTestId("profile-hidden")).toContainText(t.hidden.title);
  await expect(page.getByTestId("profile-address")).toContainText(t.notShown);
  await expect(shown).toBeChecked();
  expect(
    sql(`SELECT public, hidden_by_admin FROM accounts.teacher_profiles WHERE user_id = '${id}';`),
  ).toEqual([["t", "t"]]);
});

// --- learner -----------------------------------------------------------------------------------

let learner: { context: BrowserContext; page: Page; email: string } | undefined;

test("learner: reads the published lesson and the docs page in uz, ru and en; a visual lesson counts as complete once", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const { context, page, email } = await register(browser, "Oquvchi");
  learner = { context, page, email };
  const article = page.locator("article[data-reading-page]");

  // The course of the run is in the catalogue; enrolling opens its first lesson.
  await page.goto(`${WEB}/uz/courses/${made.course.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(made.course.title);
  await page.getByRole("button", { name: "Kursga yozilish" }).first().click();
  await page.waitForURL(new RegExp(`/uz/learn/${made.course.slug}`));

  // The text lesson: revision 4 in Uzbek, its own text in Russian, the Uzbek one in English.
  const lesson = (locale: Locale) =>
    `${WEB}/${locale}/learn/${made.course.slug}/${made.lesson.slug}`;
  expect((await page.goto(lesson("uz")))?.status()).toBe(200);
  await expect(article).toContainText(made.lesson.first);
  await expect(article.getByRole("heading", { name: made.lesson.title.uz }).first()).toBeVisible();
  await expect(article.getByText(WEB_T.uz.reading.fallback)).toHaveCount(0);
  // Neither the replaced revision nor the teacher's returned draft.
  await expect(article).not.toContainText(made.lesson.second);
  await expect(article).not.toContainText(taught.added);
  await expect(article.getByRole("img", { name: taught.alt })).toHaveCount(0);

  await page.goto(lesson("ru"));
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(article).toContainText(made.lesson.ru);
  await expect(article.getByRole("heading", { name: made.lesson.title.ru }).first()).toBeVisible();
  await expect(article.getByText(WEB_T.ru.reading.fallback)).toHaveCount(0);

  await page.goto(lesson("en"));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(article).toContainText(made.lesson.first);
  await expect(article.getByText(WEB_T.en.reading.fallback)).toBeVisible();
  await expect(article.locator("[data-reading]")).toHaveAttribute("lang", "uz");

  // The docs page, signed in as well.
  for (const [locale, slug, title] of [
    ["uz", docs.renamed, docs.uz.title],
    ["ru", docs.ru.slug, docs.ru.title],
    ["en", docs.renamed, docs.uz.title],
  ] as const) {
    expect((await page.goto(`${WEB}${docsPath(locale, slug)}`))?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }

  // The teacher's visual lesson, published by the administrator: stepped through to the end.
  const { teacher } = visuals;
  const [[user]] = sql(`SELECT id FROM accounts.profiles WHERE email = '${email}';`) as [[string]];
  const progress = () =>
    sql(
      `SELECT status, completed_at FROM learning.lesson_progress
       WHERE user_id = '${user}' AND lesson_id = '${teacher.lesson.id}';`,
    );
  const t = WEB_T.uz;
  await page.goto(`${WEB}/uz/learn/${made.course.slug}/${teacher.lesson.slug}`);
  await expect(page.getByRole("heading", { level: 2, name: teacher.title })).toBeVisible();
  // It has no "I finished the lesson" button: the last step is what counts.
  await expect(page.getByRole("button", { name: t.lesson.complete })).toHaveCount(0);
  await expect(pills(page)).toHaveCount(2);
  await expect(player(page).locator("[data-completed]")).toHaveCount(0);
  expect(progress().filter(([status]) => status === "completed")).toEqual([]);
  await click(page, player(page).getByRole("button", { name: t.visual.next }));
  expect(await stepOf(page)).toBe(1);
  await expect(player(page).locator("[data-completed]")).toHaveText(t.visual.completed);
  await expect.poll(() => progress().map(([status]) => status)).toEqual(["completed"]);
  const [[, completedAt]] = progress() as [[string, string]];
  expect(completedAt).not.toBe("");

  // Back and to the end again, and once more after a reload: still the one completion.
  await click(page, pills(page).nth(0).getByRole("button"));
  await click(page, pills(page).nth(1).getByRole("button"));
  await page.reload();
  await expect(player(page).locator("[data-completed]")).toHaveText(t.visual.completed);
  await click(page, pills(page).nth(1).getByRole("button"));
  expect(await stepOf(page)).toBe(1);
  await page.goto(`${WEB}/uz/learn/${made.course.slug}`);
  expect(progress()).toEqual([["completed", completedAt]]);
});

test("learner: /teach is for teachers, the teach and admin API answer 403, and no draft is reachable", async ({
  request,
}) => {
  test.setTimeout(180_000);
  const { page } = learner!;
  for (const locale of LOCALES) {
    for (const path of ["/teach", "/teach/content", "/teach/profile"]) {
      await page.goto(`${WEB}/${locale}${path}`);
      const main = page.getByRole("main");
      await expect(main.getByText(WEB_T[locale].teach.onlyTeachers)).toBeVisible();
      await expect(main.getByTestId("content-course")).toHaveCount(0);
      await expect(main.getByTestId("teach-draft")).toHaveCount(0);
      await expect(main.getByTestId("profile-address")).toHaveCount(0);
    }
  }
  for (const path of [
    `/teach/content/lessons/${made.lesson.id}`,
    `/teach/content/lessons/new?course=${made.course.id}`,
    `/teach/content/visual/${visuals.teacher.id}`,
    "/teach/content/visual/new",
  ]) {
    await page.goto(`${WEB}/uz${path}`);
    await expect(page.getByRole("main").getByText(WEB_T.uz.teach.onlyTeachers)).toBeVisible();
    await expect(page.locator("#lesson-text-form, [data-visual-editor]")).toHaveCount(0);
  }
  await page.goto(`${WEB}/uz/classes`);
  await expect(page.getByRole("link", { name: WEB_T.uz.teach.mode, exact: true })).toHaveCount(0);

  // The API, as this learner.
  const as = api(request, await accessToken(page, request));
  const text = { title: "API", blocks: [] };
  for (const [method, path, data] of [
    ["GET", "/teach/home"],
    ["GET", "/teach/content"],
    ["GET", `/teach/content/lessons/${made.lesson.id}/uz`],
    ["PUT", `/teach/content/lessons/${made.lesson.id}/uz/draft`, text],
    ["POST", `/teach/content/lessons/${made.lesson.id}/uz/submit`],
    ["GET", "/teach/visual-lessons"],
    ["GET", `/teach/visual-lessons/${visuals.teacher.id}`],
    ["GET", "/teach/profile"],
    ["GET", "/admin/content/review"],
    ["GET", "/admin/content/docs"],
    ["GET", `/admin/content/lessons/${made.lesson.id}/uz`],
    ["PUT", `/admin/content/lessons/${made.lesson.id}/uz/draft`, text],
    ["POST", `/admin/content/lessons/${made.lesson.id}/uz/publish`],
    ["POST", `/admin/content/docs/${docs.id}/uz/publish`],
    ["GET", "/admin/visual-lessons"],
    ["POST", "/admin/visual-lessons/import", { source: "slug: x" }],
    ["POST", `/admin/visual-lessons/${visuals.copy.id}/publish`],
    ["GET", `/admin/courses/${made.course.id}/teachers`],
  ] as const) {
    const answer =
      method === "GET" ? await as.get(path) : await as.send(method, path, data ?? undefined);
    expect(answer.status(), `${method} ${path}`).toBe(403);
  }
  for (const route of ["/teach/media", "/admin/media"]) {
    const upload = await request.post(`${API.url}/api/v1${route}`, {
      headers: { host: API.host, authorization: `Bearer ${await accessToken(page, request)}` },
      multipart: { file: { name: "a.png", mimeType: "image/png", buffer: png(4) } },
    });
    expect(upload.status(), route).toBe(403);
  }

  // Drafts by address: an imported course and its lesson, a draft lesson of the published
  // course, a visual lesson that is only a file's draft.
  const [[importedCourse, importedLesson]] = sql(
    `SELECT c.slug, l.slug FROM catalog.lessons l JOIN catalog.courses c ON c.id = l.course_id
     WHERE c.code = '${IMPORTED.code}' ORDER BY l.created_at LIMIT 1;`,
  ) as [[string, string]];
  for (const path of [
    `/courses/${importedCourse}`,
    `/learn/${importedCourse}`,
    `/learn/${importedCourse}/${importedLesson}`,
    `/learn/${made.course.slug}/${taught.draft.slug}`,
    `/visual/${VISUAL_FILES[0]}`,
  ]) {
    for (const locale of LOCALES) {
      const answer = await page.goto(`${WEB}/${locale}${path}`);
      expect(answer?.status(), `/${locale}${path}`).toBe(404);
    }
  }
  // The catalogue and the course's contents name none of them.
  await page.goto(`${WEB}/uz/courses`);
  await expect(page.getByRole("main")).toContainText(made.course.title);
  await expect(page.getByRole("main")).not.toContainText(IMPORTED.title);
  await page.goto(`${WEB}/uz/learn/${made.course.slug}`);
  await expect(page.getByRole("main")).toContainText(visuals.teacher.lesson.title);
  await expect(page.getByRole("main")).not.toContainText(taught.draft.title);
  // And by the API.
  for (const path of [
    `/courses/${importedCourse}`,
    `/me/learning/courses/${importedCourse}/lessons/${importedLesson}`,
    `/me/learning/courses/${made.course.slug}/lessons/${taught.draft.slug}`,
    `/visual-lessons/${VISUAL_FILES[0]}`,
  ]) {
    expect((await as.get(path)).status(), path).toBe(404);
  }
  const lessonText = await as.get(
    `/me/learning/courses/${made.course.slug}/lessons/${made.lesson.slug}`,
  );
  expect(lessonText.status()).toBe(200);
  const body = await lessonText.text();
  expect(body).toContain(made.lesson.first);
  expect(body).not.toContain(taught.added);
  await learner!.context.close();
});

// --- after it all ------------------------------------------------------------------------------

test("after it all: every imported text and visual lesson file is still a draft, and only the run's own are published", async () => {
  // The 105 lesson files: one draft each, nothing published, their courses still drafts.
  const codes = ["BASH-101", "GIT-101", "K8S-101", "K8S-SEC-201", "TOFU-101"];
  const list = codes.map((code) => `'${code}'`).join(", ");
  expect(
    sql(
      `SELECT r.locale, r.state, count(*) FROM catalog.content_revisions r
       JOIN catalog.lessons l ON l.id = r.owner_id AND r.owner_kind = 'lesson'
       JOIN catalog.courses c ON c.id = l.course_id
       WHERE c.code IN (${list}) GROUP BY 1, 2 ORDER BY 1, 2;`,
    ),
  ).toEqual([
    ["en", "draft", "35"],
    ["ru", "draft", "35"],
    ["uz", "draft", "35"],
  ]);
  expect(sql(`SELECT DISTINCT status FROM catalog.courses WHERE code IN (${list});`)).toEqual([
    ["draft"],
  ]);
  expect(
    sql(
      `SELECT count(*) FROM catalog.content_revisions
       WHERE imported_at IS NOT NULL AND state <> 'draft';`,
    ),
  ).toEqual([["0"]]);
  // The four files: a draft each and never a published revision.
  expect(
    sql(
      `SELECT v.slug, r.state FROM catalog.visual_lessons v
       JOIN catalog.visual_revisions r ON r.visual_id = v.id
       WHERE v.slug IN (${VISUAL_FILES.map((slug) => `'${slug}'`).join(", ")}) ORDER BY 1;`,
    ),
  ).toEqual(VISUAL_FILES.map((slug) => [slug, "draft"]));
  // What this run published is what it made: the lessons of its course, its docs page, its two
  // visual lessons.
  const since = sql(
    `SELECT owner_kind, owner_id::text, locale FROM catalog.content_revisions
     WHERE state = 'published' AND title LIKE '%${RUN}%'
     UNION ALL
     SELECT 'visual', v.slug, '' FROM catalog.visual_revisions r
     JOIN catalog.visual_lessons v ON v.id = r.visual_id
     WHERE r.state = 'published' AND v.slug LIKE '%${RUN}%' ORDER BY 1, 2, 3;`,
  );
  expect(since).toEqual(
    [
      ["doc", docs.id, "ru"],
      ["doc", docs.id, "uz"],
      ["lesson", made.lesson.id, "ru"],
      ["lesson", made.lesson.id, "uz"],
      ["lesson", visuals.teacher.lesson.id, "uz"],
      ["visual", visuals.copy.slug, ""],
      ["visual", visuals.teacher.slug, ""],
    ].sort((a, b) => a.join().localeCompare(b.join())),
  );
});

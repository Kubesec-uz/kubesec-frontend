import { LOCALE_COOKIE, locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Locator, type Page } from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { ADMIN_URL, API_URL, WEB_URL } from "./env.ts";
import { click, expectAccessible, setProfileLocale, signIn, watchErrors } from "./helpers.ts";

/**
 * Editable pages (step 20): the admin editor of "about" and the public page it publishes, against
 * the fixture API (api/pages.ts). The fixture keeps a copy of the page per signed-in person, so
 * each test signs the same new administrator in to both apps: what that person publishes in the
 * admin app is what the web app then shows them, and nobody else.
 */

const ADMIN = { uz: adminUz, ru: adminRu, en: adminEn };
const WEB = { uz: webUz, ru: webRu, en: webEn };

/** A message with its `{arguments}` filled in. */
const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

/** A 1×1 PNG: the smallest file the browser shows and the API takes. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** Admin paths are relative: the project's base address is the admin app. */
const admin = (path: string) => path;
const web = (path: string) => `${WEB_URL}${path}`;

/** A new administrator, signed in to the admin app in `ui` and to the web app. */
async function signInBoth(page: Page, ui: Locale) {
  const user = await signIn(page, { app: "admin", to: "/content/pages" });
  await setProfileLocale(page, user, ui);
  await page.context().addCookies([{ name: LOCALE_COOKIE, value: ui, url: ADMIN_URL }]);
  // The identity server's cookie still names this person: the web app signs the same one in.
  await page.goto(web(`/uz/login?callbackUrl=${encodeURIComponent("/uz/about")}`));
  await page.waitForURL(web("/uz/about"));
  return user;
}

/** The editor's texts in the admin's language, and the parts of the page the tests use. */
function editor(page: Page, ui: Locale) {
  const t = ADMIN[ui].pages;
  const main = page.getByRole("main");
  const block = (n: number, type: keyof typeof t.types) =>
    main.getByRole("group", {
      name: fill(t.blocks.label, { n, type: t.types[type] }),
      exact: true,
    });
  return {
    t,
    main,
    block,
    blocks: main.locator("[data-block]"),
    async add(type: keyof typeof t.types) {
      await main.getByLabel(t.blocks.addType).selectOption(type);
      await click(page, main.getByRole("button", { name: t.blocks.add, exact: true }));
    },
    save: () => click(page, main.getByRole("button", { name: t.editor.saveDraft, exact: true })),
    async publish() {
      await click(page, main.getByRole("button", { name: t.editor.publish, exact: true }));
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(t.editor.publishConfirm.title);
      await click(
        page,
        dialog.getByRole("button", { name: t.editor.publishConfirm.action, exact: true }),
      );
      await expect(dialog).toHaveCount(0);
    },
    preview: main.locator("section", {
      has: page.getByRole("heading", { name: t.preview.title, exact: true }),
    }),
    status: main.getByTestId("page-status"),
    /** What the form said after an action ("✓ Draft saved"). */
    said: (text: string) => main.getByRole("status").filter({ hasText: text }),
  };
}

/** A field of a block by the start of its label (a hint or an error may follow it). */
const field = (within: Locator, label: string) =>
  within.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));

for (const language of locales) {
  test(`editor and public page in ${language}: draft, preview, publish, history`, async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await signInBoth(page, language);
    const before = WEB[language].about.title;
    const title = `E2E ${language} sarlavha`;

    // The public page before: the seeded text.
    await page.goto(web(`/${language}/about`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(before);
    await expect(page.getByRole("note")).toHaveCount(0);

    // The list: every language with its state, in the admin's language.
    await page.goto(admin("/content/pages"));
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    const { t, main, block, blocks, add, save, publish, preview, status, said } = editor(
      page,
      language,
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
    await expect(
      page.getByRole("link", { name: ADMIN[language].nav.pages, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    for (const other of locales) {
      await expect(main.locator(`[data-language="${other}"]`)).toContainText(t.state.published);
    }
    await click(page, main.locator(`[data-language="${language}"]`).getByRole("link"));
    await expect(page).toHaveURL(admin(`/content/pages/about/${language}`));
    await expect(blocks).toHaveCount(7);

    // The hero's title, in the content's language.
    const heroTitle = block(1, "hero").getByLabel(t.fields.title, { exact: true });
    await expect(heroTitle).toHaveValue(before);
    await expect(heroTitle).toHaveAttribute("lang", language);
    await heroTitle.fill(title);
    // The page's own title is the document title of the public page.
    await expect(field(main, t.editor.pageTitle)).toHaveValue(before);
    await field(main, t.editor.pageTitle).fill(`${title} (title)`);

    // A rich text, written with the toolbar and by hand.
    await add("richText");
    const text = block(8, "richText");
    const area = field(text, t.richText.label);
    await expect(area).toBeFocused();
    await area.fill("qalin");
    await area.selectText();
    await click(page, text.getByRole("button", { name: t.richText.tools.bold, exact: true }));
    await expect(area).toHaveValue("**qalin**");
    await area.fill(
      "Bu **qalin**, _kursiv_, `kube_system` va [havola](/courses).\n\n- bir\n- ikki\n\n[yomon](javascript:alert(1))",
    );

    // Up with the keyboard: the focus stays on the button of the block that moved.
    const up = (n: number) =>
      main.getByRole("button", {
        name: fill(t.blocks.moveUp, {
          name: fill(t.blocks.label, { n, type: t.types.richText }),
        }),
        exact: true,
      });
    await up(8).focus();
    await page.keyboard.press("Enter");
    await expect(up(7)).toBeFocused();
    await expect(main.getByRole("status").filter({ hasText: t.types.richText })).toContainText(
      fill(t.blocks.moved, { type: t.types.richText, position: 7, total: 8 }),
    );
    await page.keyboard.press("Space");
    await expect(up(6)).toBeFocused();
    await expect(field(block(6, "richText"), t.richText.label)).toHaveValue(/kube_system/);

    // An image needs its alt text; an unsafe address is refused before anything is sent.
    await add("image");
    const image = block(9, "image");
    await image.locator('input[type="file"]').setInputFiles({
      name: "pixel.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(image.locator("img")).toHaveAttribute("src", /^\/api\/media\/[0-9a-f-]{36}$/);
    await save();
    await expect(main.getByRole("alert").filter({ hasText: t.editor.fix })).toContainText(
      fill(t.editor.fixBlocks, { blocks: "6, 9" }),
    );
    await expect(image.getByRole("alert")).toHaveText(t.problems.required);
    await expect(block(6, "richText").getByRole("alert")).toHaveText(t.problems.unsafeHref);
    await field(image, t.fields.alt).fill("E2E rasm tavsifi");
    await field(block(6, "richText"), t.richText.label).fill(
      "Bu **qalin**, _kursiv_, `kube_system` va [havola](/courses).\n\n- bir\n- ikki",
    );

    // The preview is the public renderer, fed with the form.
    await expect(preview.getByRole("heading", { level: 2, name: title })).toBeVisible();
    await expect(preview.locator("strong")).toHaveText("qalin");
    await expect(preview.locator("em")).toHaveText("kursiv");
    await expect(preview.locator("code")).toHaveText("kube_system");
    await expect(preview.getByRole("link", { name: "havola" })).toHaveAttribute("href", "/courses");
    await expect(preview.getByRole("listitem").filter({ hasText: /^ikki$/ })).toBeVisible();
    await expect(preview.getByRole("img", { name: "E2E rasm tavsifi" })).toBeVisible();

    await save();
    await expect(said(t.editor.saved)).toBeVisible();
    await expect(status).toHaveText(fill(t.editor.status.publishedDraft, { number: 1 }));

    // The editor at both widths: nothing sticks out, axe is clean.
    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 900 });
    await expectAccessible(page, 390);
    await page.setViewportSize({ width: 1440, height: 900 });

    // A draft changes nothing for readers.
    await page.goto(web(`/${language}/about`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(before);

    await page.goto(admin(`/content/pages/about/${language}`));
    await expect(block(1, "hero").getByLabel(t.fields.title, { exact: true })).toHaveValue(title);
    await publish();
    await expect(said(t.editor.published)).toBeVisible();
    await expect(status).toHaveText(fill(t.editor.status.published, { number: 2 }));
    const history = main.locator("section", {
      has: page.getByRole("heading", { name: t.history.title, exact: true }),
    });
    await expect(history.locator("tbody tr")).toHaveCount(2);
    await expect(history.locator("tbody tr").first()).toContainText(t.state.published);
    await expect(history.locator("tbody tr").last()).toContainText(t.state.superseded);

    // The public page after: the new text, its image, and the fixed contact section below.
    await page.goto(web(`/${language}/about`));
    const content = page.getByRole("main");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page).toHaveTitle(new RegExp(`^${title} \\(title\\)`));
    await expect(content.locator("strong")).toHaveText("qalin");
    await expect(content.getByRole("link", { name: "havola" })).toHaveAttribute(
      "href",
      `/${language}/courses`,
    );
    const picture = content.getByRole("img", { name: "E2E rasm tavsifi" });
    await expect(picture).toHaveAttribute("src", /^\/api\/media\/[0-9a-f-]{36}$/);
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await expect(content.locator("script, iframe, [onerror]")).toHaveCount(0);
    await expect(
      content.getByRole("heading", { level: 2, name: WEB[language].about.contactTitle }),
    ).toBeVisible();
    await expect(page.getByRole("note")).toHaveCount(0);
    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 900 });
    await expectAccessible(page, 390);
    await page.setViewportSize({ width: 1440, height: 900 });

    // History: look at the first revision, then restore it into the draft.
    await page.goto(admin(`/content/pages/about/${language}`));
    await click(
      page,
      history.getByRole("link", { name: fill(t.history.viewName, { number: 1 }), exact: true }),
    );
    const viewed = main.locator("section", { has: page.locator("#revision") });
    await expect(page.locator("#revision")).toContainText(fill(t.history.revision, { number: 1 }));
    await expect(viewed.getByRole("heading", { name: before })).toBeVisible();
    await click(
      page,
      history.getByRole("button", {
        name: fill(t.history.restoreName, { number: 1 }),
        exact: true,
      }),
    );
    const dialog = page.getByRole("dialog");
    await click(
      page,
      dialog.getByRole("button", { name: t.history.restoreConfirm.action, exact: true }),
    );
    await expect(dialog).toHaveCount(0);
    await expect(said(fill(t.editor.restored, { number: 1 }))).toBeVisible();
    await expect(block(1, "hero").getByLabel(t.fields.title, { exact: true })).toHaveValue(before);
    await expect(blocks).toHaveCount(7);
    await expect(status).toHaveText(fill(t.editor.status.publishedDraft, { number: 2 }));
    await expect(page).toHaveURL(admin(`/content/pages/about/${language}`));

    // Restoring publishes nothing; discarding the draft brings the published text back.
    await page.goto(web(`/${language}/about`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await page.goto(admin(`/content/pages/about/${language}`));
    await click(page, main.getByRole("button", { name: t.editor.discard, exact: true }));
    await click(
      page,
      page.getByRole("dialog").getByRole("button", {
        name: t.editor.discardConfirm.action,
        exact: true,
      }),
    );
    await expect(said(t.editor.discarded)).toBeVisible();
    await expect(block(1, "hero").getByLabel(t.fields.title, { exact: true })).toHaveValue(title);
    await expect(status).toHaveText(fill(t.editor.status.published, { number: 2 }));
    errors.expectNone();
  });
}

test("a language nothing is written in: missing in the list, Uzbek with a notice for readers", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  const user = await signInBoth(page, "uz");
  const forgotten = await page.request.post(
    `${API_URL}/e2e/pages?user=${encodeURIComponent(user)}`,
    { data: { locale: "en" } },
  );
  expect(forgotten.ok()).toBe(true);
  const { t, main, block, add, publish, status, blocks } = editor(page, "uz");

  await page.goto(admin("/content/pages"));
  await expect(main.locator('[data-language="en"]')).toContainText(t.state.missing);
  await expect(main.locator('[data-language="ru"]')).toContainText(t.state.published);

  // Readers of the English page get the whole Uzbek page, marked as Uzbek, and are told so.
  await page.goto(web("/en/about"));
  await expect(page.getByRole("note")).toHaveText(WEB.en.about.fallback);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(WEB.uz.about.title);
  expect(await heading.evaluate((el) => el.closest("[lang]")?.getAttribute("lang"))).toBe("uz");
  // The fixed part of the page stays in the page's language.
  await expect(
    page.getByRole("heading", { level: 2, name: WEB.en.about.contactTitle }),
  ).toBeVisible();
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 900 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Writing it: an empty form, which cannot be published as it is.
  await page.goto(admin("/content/pages/about/en"));
  await expect(status).toHaveText(t.editor.status.missing);
  await expect(blocks).toHaveCount(0);
  await expect(main.getByText(t.blocks.empty)).toBeVisible();
  await click(page, main.getByRole("button", { name: t.editor.publish, exact: true }));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(main.getByRole("alert").filter({ hasText: t.editor.fix })).toBeVisible();

  await field(main, t.editor.pageTitle).fill("About KubeSec");
  await add("hero");
  await block(1, "hero").getByLabel(t.fields.title, { exact: true }).fill("Written in English");
  await publish();
  await expect(status).toHaveText(fill(t.editor.status.published, { number: 1 }));

  await page.goto(web("/en/about"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Written in English");
  await expect(page).toHaveTitle(/About KubeSec/);
  await expect(page.getByRole("note")).toHaveCount(0);
  errors.expectNone();
});

test("what the API refuses is shown at the block; an empty block goes without a question", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await signInBoth(page, "uz");
  const { t, main, block, add, save, blocks, said } = editor(page, "uz");
  await page.goto(admin("/content/pages/about/uz"));

  // The fixture refuses the text "[422]" as core-api refuses what only it can check.
  await add("heading");
  const heading = block(8, "heading");
  await field(heading, t.fields.headingText).fill("[422]");
  await save();
  await expect(heading.getByRole("alert")).toHaveText(t.problems.invalid);
  await expect(main.getByRole("alert").filter({ hasText: t.editor.fix })).toContainText(
    fill(t.editor.fixBlocks, { blocks: "8" }),
  );
  await expect(said(t.editor.saved)).toHaveCount(0);

  // A block with text asks before it is deleted.
  const remove = (n: number, type: keyof typeof t.types) =>
    main.getByRole("button", {
      name: fill(t.blocks.remove, { name: fill(t.blocks.label, { n, type: t.types[type] }) }),
      exact: true,
    });
  await click(page, remove(8, "heading"));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(t.blocks.removeConfirm.title);
  await page.keyboard.press("Escape");
  await expect(blocks).toHaveCount(8);
  await click(page, remove(8, "heading"));
  await click(
    page,
    dialog.getByRole("button", { name: t.blocks.removeConfirm.action, exact: true }),
  );
  await expect(blocks).toHaveCount(7);
  // Deleting did not save the form by the way.
  await expect(said(t.editor.saved)).toHaveCount(0);

  await add("cta");
  await expect(blocks).toHaveCount(8);
  await click(page, remove(8, "cta"));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(blocks).toHaveCount(7);

  // A call to action with a script address never leaves the form.
  await add("cta");
  const cta = block(8, "cta");
  await cta.getByLabel(t.fields.title, { exact: true }).fill("Boshlang");
  await field(cta, t.fields.buttonLabel).fill("Kurslar");
  await field(cta, t.fields.href).fill("javascript:alert(1)");
  await save();
  await expect(cta.getByRole("alert")).toHaveText(t.problems.unsafeHref);
});

test("an upload that is not an image is refused, with the API's reason", async ({ page }) => {
  await signInBoth(page, "uz");
  const { t, main, block, add } = editor(page, "uz");
  await page.goto(admin("/content/pages/about/uz"));
  await add("image");
  const image = block(8, "image");
  const input = image.locator('input[type="file"]');

  // The browser already knows this one.
  await input.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("x"),
  });
  await expect(image.getByRole("alert")).toHaveText(t.image.wrongType);

  // Named and typed as a PNG, but its bytes are not: only the API can tell.
  await input.setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("x") });
  await expect(image.getByRole("alert")).toContainText(ADMIN.uz.errors.codes.imageType);
  await expect(image.locator("img")).toHaveCount(0);
  await expect(main.locator("[data-block]")).toHaveCount(8);
});

test("the public page without a session, and the image address", async ({ page }) => {
  for (const language of locales) {
    await page.goto(web(`/${language}/about`));
    const about = WEB[language].about;
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(about.title);
    await expect(page.getByRole("heading", { level: 2, name: about.teamTitle })).toBeVisible();
    await expect(page.getByRole("main").getByText(about.memberName)).toHaveCount(4);
    await expect(page.getByRole("note")).toHaveCount(0);
  }
  // An address that names no upload is a plain 404, in both apps.
  for (const base of [WEB_URL, ADMIN_URL]) {
    for (const id of ["not-a-uuid", "00000000-0000-4000-8000-000000000000"]) {
      const answer = await page.request.get(`${base}/api/media/${id}`);
      expect(answer.status(), `${base} ${id}`).toBe(404);
    }
  }
});

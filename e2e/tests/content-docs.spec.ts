import { expect, test } from "@playwright/test";
import { DOC } from "../api/content.ts";
import { ADMIN, editor, field, fill, signInAs } from "./content.ts";
import { click, expectAccessible, watchErrors } from "./helpers.ts";

/**
 * The docs of the admin panel (step 21) against the fixture API (api/content.ts): the tree of
 * sections and pages, a page written and published with its own slug per language, and the
 * review queue with its review mode.
 */

const t = ADMIN.uz.contentEditor;
const d = t.docs;
const LANGUAGE = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };

test("docs: a section and a page are created, named, published per language, moved, deleted", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await signInAs(page, "/content/docs");
  const main = page.getByRole("main");
  const node = (name: string) => main.getByRole("group", { name, exact: true });
  /** The node with everything under it. */
  const branch = (name: string) =>
    main.locator("li[data-node]", { has: page.getByRole("group", { name, exact: true }) }).last();
  const top = main.locator("li[data-node]:not(li[data-node] li[data-node])");
  const said = (text: string) => main.getByRole("status").filter({ hasText: text });
  const state = (name: string, language: keyof typeof LANGUAGE) =>
    node(name).locator(`[data-language="${language}"]`);

  // What is there: a published page cannot be deleted, nor a section with pages in it.
  await expect(top).toHaveCount(2);
  await expect(node("[SAHIFA 1]")).toContainText("/uz/docs/bolim-1/sahifa-1");
  await expect(state("[SAHIFA 1]", "uz")).toContainText(t.state.published);
  await expect(state("[SAHIFA 1]", "ru")).toContainText(t.state.submitted);
  await expect(state("[SAHIFA 1]", "en")).toContainText(t.state.missing);
  for (const name of ["[SAHIFA 1]", "[BOʻLIM 1]"]) {
    await expect(
      node(name).getByRole("button", { name: fill(d.delete, { name }), exact: true }),
    ).toHaveAttribute("aria-disabled", "true");
  }

  // A new section needs its Uzbek name first; a slug that is not one is held back.
  await click(page, main.getByRole("button", { name: d.addSection, exact: true }).first());
  await expect(said(d.said.sectionAdded)).toBeVisible();
  await expect(top).toHaveCount(3);
  const names = node(d.unnamed).getByRole("form", {
    name: fill(d.nameOf, { language: LANGUAGE.uz }),
  });
  if ((await names.count()) === 0) {
    await click(page, node(d.unnamed).getByRole("button", { name: d.names, exact: true }));
  }
  await expect(field(node(d.unnamed), fill(d.nameTitle, { language: LANGUAGE.ru }))).toBeDisabled();
  await field(names, fill(d.nameTitle, { language: LANGUAGE.uz })).fill("[BOʻLIM 3]");
  await field(names, fill(d.nameSlug, { language: LANGUAGE.uz })).fill("Boʻlim 3");
  await click(page, names.getByRole("button", { name: d.saveName, exact: true }));
  await expect(names.getByText(d.slugRule)).toBeVisible();
  await field(names, fill(d.nameSlug, { language: LANGUAGE.uz })).fill("bolim-3");
  await click(page, names.getByRole("button", { name: d.saveName, exact: true }));
  await expect(said(fill(d.said.named, { language: LANGUAGE.uz }))).toBeVisible();
  await expect(node("[BOʻLIM 3]")).toBeVisible();
  await expect(state("[BOʻLIM 3]", "uz")).toContainText(d.named);
  await expect(state("[BOʻLIM 3]", "ru")).toContainText(d.nameUzbek);

  // A page in it opens in the editor: its Uzbek text with a slug, published.
  await click(
    page,
    node("[BOʻLIM 3]").getByRole("button", {
      name: fill(d.addPageIn, { name: "[BOʻLIM 3]" }),
      exact: true,
    }),
  );
  await expect(page).toHaveURL(/\/content\/docs\/[0-9a-f-]{36}\?lang=uz$/);
  const address = page.url().replace(/\?.*$/, "");
  const uz = editor(page);
  await expect(page.locator("h1")).toHaveText(d.untitled);
  await uz.title.fill("[SAHIFA 3]");
  await field(main, t.fields.slug).fill("sahifa-3");
  await expect(main.getByTestId("doc-path")).toHaveText("/uz/docs/bolim-3/sahifa-3");
  await field(await uz.add("richText"), uz.p.fields.text).fill("[MATN]");
  // A docs page has no quiz block: a quiz belongs to a course.
  await expect(
    main.getByLabel(uz.p.blocks.addType).last().locator('option[value="quiz"]'),
  ).toHaveCount(0);
  await uz.publish();
  await expect(uz.said(fill(t.said.published, { number: 1 }))).toBeVisible();

  // Russian: its own title and slug make its own address; until published, readers get Uzbek.
  await click(page, uz.language("ru"));
  await expect(page).toHaveURL(`${address}?lang=ru`);
  await expect(main.getByTestId("fallback-hint")).toBeVisible();
  await expect(main.getByTestId("doc-path")).toHaveText("/ru/docs/bolim-3/sahifa-3");
  await uz.title.fill("[СТРАНИЦА 3]");
  await field(main, t.fields.slug).fill("Страница");
  await uz.save();
  await expect(main.getByText(uz.p.problems.anchor)).toBeVisible();
  await field(main, t.fields.slug).fill("stranitsa-3");
  await expect(main.getByTestId("doc-path")).toHaveText("/ru/docs/bolim-3/stranitsa-3");
  await field(await uz.add("richText"), uz.p.fields.text).fill("[ТЕКСТ]");
  await uz.publish();
  await expect(uz.said(fill(t.said.published, { number: 1 }))).toBeVisible();
  await page.reload();
  await expect(main.getByTestId("fallback-hint")).toHaveCount(0);
  await expect(field(main, t.fields.slug)).toHaveValue("stranitsa-3");
  await expect(uz.history.locator("tbody tr")).toHaveCount(1);
  await expectAccessible(page, 1440);

  // The tree has the page with its address and the state of each language.
  await click(page, main.getByRole("link", { name: `← ${d.title}` }));
  await expect(page).toHaveURL("/content/docs");
  await expect(node("[SAHIFA 3]")).toContainText("/uz/docs/bolim-3/sahifa-3");
  await expect(state("[SAHIFA 3]", "uz")).toContainText(t.state.published);
  await expect(state("[SAHIFA 3]", "ru")).toContainText(t.state.published);
  await expect(state("[SAHIFA 3]", "en")).toContainText(t.state.missing);
  await expect(branch("[BOʻLIM 3]").locator("li[data-node]")).toHaveCount(1);

  // The draft page moves into another section.
  await node("[SAHIFA 2]")
    .getByRole("combobox", { name: fill(d.moveTo, { name: "[SAHIFA 2]" }), exact: true })
    .selectOption({ label: "[BOʻLIM 2]" });
  await click(
    page,
    node("[SAHIFA 2]").getByRole("button", {
      name: fill(d.moveHere, { name: "[SAHIFA 2]" }),
      exact: true,
    }),
  );
  await expect(said(fill(d.said.moved, { name: "[SAHIFA 2]" }))).toBeVisible();
  await expect(branch("[BOʻLIM 2]").locator("li[data-node]")).toHaveCount(1);
  await expect(
    branch("[BOʻLIM 2]").getByRole("link", { name: "[SAHIFA 2]", exact: true }),
  ).toBeVisible();
  await expect(branch("[BOʻLIM 1]").locator("li[data-node]")).toHaveCount(1);

  // The order among siblings: the first section goes down by one, with the keyboard.
  const down = node("[BOʻLIM 1]").getByRole("button", {
    name: fill(d.moveDown, { name: "[BOʻLIM 1]" }),
    exact: true,
  });
  await down.focus();
  await page.keyboard.press("Enter");
  await expect(top.nth(1).getByRole("group").first()).toHaveAccessibleName("[BOʻLIM 1]");
  await expect(top.first().getByRole("group").first()).toHaveAccessibleName("[BOʻLIM 2]");
  await page.reload();
  await expect(top.first().getByRole("group").first()).toHaveAccessibleName("[BOʻLIM 2]");

  // A draft page is deleted after a question; its section, empty now, after it.
  const dialog = page.getByRole("dialog");
  for (const name of ["[SAHIFA 2]", "[BOʻLIM 2]"]) {
    await click(
      page,
      node(name).getByRole("button", { name: fill(d.delete, { name }), exact: true }),
    );
    await expect(dialog).toContainText(fill(d.deleteConfirm.text, { name }));
    await click(page, dialog.getByRole("button", { name: d.deleteConfirm.action, exact: true }));
    await expect(said(fill(d.said.deleted, { name }))).toBeVisible();
    await expect(node(name)).toHaveCount(0);
    await expect(dialog).toHaveCount(0);
  }
  await expect(top).toHaveCount(2);
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  errors.expectNone();
});

test("review queue: oldest first, the two texts side by side, returned and published", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signInAs(page, "/content/review");
  const q = t.queue;
  const main = page.getByRole("main");
  const rows = page.locator("tbody tr");
  const { said, dialog, confirm, ...ui } = editor(page);

  // The lesson was sent a day before the docs page; each row says what, where and by whom.
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("runAsNonRoot va runAsUser");
  await expect(rows.first()).toContainText(q.kinds.lesson);
  await expect(rows.first()).toContainText("Pod Security Standards");
  await expect(rows.first()).toContainText(q.first);
  await expect(rows.last()).toContainText("[СТРАНИЦА 1]");
  await expect(rows.last()).toContainText(q.kinds.doc);
  await expect(rows.last()).toContainText(LANGUAGE.ru);
  await expect(rows.last()).toContainText("[ISM FAMILIYA] 1");

  // The docs page in review mode: nothing is published in Russian, so the sent text stands alone.
  await click(page, rows.last().getByRole("link", { name: "[СТРАНИЦА 1]" }));
  await expect(page).toHaveURL(`/content/docs/${DOC.page}?lang=ru&review=1`);
  const review = main.getByRole("region", { name: t.review.title, exact: true });
  await expect(review.getByRole("region", { name: t.review.publishedNone })).toContainText(
    t.review.first,
  );
  await expect(review.getByRole("region", { name: t.review.submitted })).toContainText("[ТЕКСТ]");
  await expectAccessible(page, 1440);

  // Returned with a note: it leaves the queue.
  await click(page, ui.button(t.bar.return));
  await dialog.getByLabel(t.returnDialog.note).fill("[IZOH]");
  await confirm(t.returnDialog.action);
  await expect(said(t.said.returned)).toBeVisible();
  await click(page, main.getByRole("link", { name: t.toReview, exact: true }));
  await expect(rows).toHaveCount(1);

  // The lesson is published from review mode: the queue is empty.
  await click(page, rows.first().getByRole("link", { name: "runAsNonRoot va runAsUser" }));
  await expect(page).toHaveURL(/lang=uz&review=1$/);
  await expect(review.getByRole("region", { name: t.review.submitted })).toContainText("[MATN]");
  await ui.publish();
  await expect(said(fill(t.said.published, { number: 1 }))).toBeVisible();
  await page.goto("/content/review");
  await expect(main.getByText(q.empty)).toBeVisible();
  await expect(rows).toHaveCount(0);
  errors.expectNone();
});

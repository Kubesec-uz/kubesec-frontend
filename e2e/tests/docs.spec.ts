import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import en from "../../apps/web/messages/en.json" with { type: "json" };
import ru from "../../apps/web/messages/ru.json" with { type: "json" };
import uz from "../../apps/web/messages/uz.json" with { type: "json" };
import { WEB_URL } from "./env.ts";
import {
  charactersPerLine,
  click,
  expectAccessible,
  layoutShift,
  sentenceOf,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * The docs of step 21 against the fixture's tree (e2e/api/docs.ts): "Pod nima?" is translated
 * and has its own address in Russian and English; the sample page has every block and exists in
 * Uzbek only; one page is four levels deep; one address is an old one.
 */
const messages = { uz, ru, en } as const;
const POD: Record<Locale, { path: string; title: string; section: string }> = {
  uz: { path: "kubernetes-asoslari/pod-nima", title: "Pod nima?", section: "Kubernetes asoslari" },
  ru: { path: "osnovy-kubernetes/chto-takoe-pod", title: "[RU] Pod", section: "[RU] Kubernetes" },
  en: { path: "kubernetes-basics/what-is-a-pod", title: "[EN] Pod", section: "[EN] Kubernetes" },
};
const SAMPLE = "devops/bloklar-namunasi";
const DEEP = "xavfsizlik/tarmoq/siyosatlar/default-deny";
const BLOCKS = [
  "heading",
  "code",
  "terminal",
  "callout",
  "table",
  "tabs",
  "labLink",
  "visual",
  "video",
];

const tree = (page: Page, locale: Locale = "uz") =>
  page.getByRole("navigation", { name: messages[locale].docs.root });
const outline = (page: Page) => page.locator('nav[aria-labelledby="toc"]');
const main = (page: Page) => page.locator("main[data-reading-page]");

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test(`docs page ${locale} @${width}: the translated page, then every block on the sample page`, async ({
      page,
    }) => {
      const errors = watchErrors(page);
      const t = messages[locale];
      await page.setViewportSize({ width, height: 900 });

      // The page that has a text in every language, at its address in this one.
      await page.goto(`/${locale}/docs/${POD[locale].path}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(POD[locale].title);
      await expect(main(page).getByText(t.reading.fallback)).toHaveCount(0);
      await expect(tree(page, locale).locator('[aria-current="page"]')).toHaveText(
        POD[locale].title,
      );
      await expect(page.getByRole("navigation", { name: t.common.breadcrumb })).toContainText(
        POD[locale].section,
      );
      await expect(outline(page).getByRole("link")).toHaveCount(2);
      await expect(
        main(page).getByText(t.docs.updated.replace("{date}", "")).first(),
      ).toBeVisible();
      await expect(main(page).locator('[data-block="code"] pre')).toContainText("kind: Pod");
      await expect(main(page).getByRole("note")).toContainText(t.reading.callout.note);
      await page.evaluate(() => document.fonts.ready);
      await expectAccessible(page, width);

      // The sample page is Uzbek only: other languages get it with a notice and its language.
      await page.goto(`/${locale}/docs/${SAMPLE}`);
      for (const type of BLOCKS) {
        await expect(main(page).locator(`[data-block="${type}"]`).first(), type).toBeVisible();
      }
      await expect(main(page).getByRole("img", { name: "[RASM TAVSIFI]" })).toBeVisible();
      await expect(main(page).getByText(t.reading.fallback)).toHaveCount(locale === "uz" ? 0 : 1);
      await expect(main(page).locator("[data-reading]")).toHaveAttribute("lang", "uz");
      await expect(main(page).getByRole("link", { name: "[XAVFLI HAVOLA]" })).toHaveCount(0);
      if (width === 390) {
        const table = main(page).locator('[data-block="table"] [role="region"]');
        expect(await table.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      }
      await page.evaluate(() => document.fonts.ready);
      await expectAccessible(page, width);
      errors.expectNone();
    });
  }
}

for (const locale of locales) {
  test(`the reading column holds 65 to 75 characters a line (${locale})`, async ({ page }) => {
    // The translated page: its text is in the page's language, and the column goes by it
    // (Cyrillic letters are wider than Latin ones).
    await page.goto(`/${locale}/docs/${POD[locale].path}`);
    const perLine = await charactersPerLine(main(page), sentenceOf(messages[locale]));
    expect(perLine).toBeGreaterThanOrEqual(65);
    expect(perLine).toBeLessThanOrEqual(75);
  });
}

test("tree: four levels, sections fold, the open page is marked", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`/uz/docs/${POD.uz.path}`);
  const nav = tree(page);
  await expect(nav.locator('[aria-current="page"]')).toHaveText("Pod nima?");
  // First-level sections start open; a deeper one is closed until its page is the open one.
  await expect(nav.getByRole("link", { name: "RBAC", exact: true })).toBeVisible();
  const deep = nav.getByRole("link", { name: "[SAHIFA] default deny" });
  await expect(deep).toBeHidden();
  await click(page, nav.locator("summary", { hasText: "[BOʻLIM] tarmoq" }));
  await expect(deep).toBeHidden();
  // The keyboard opens a section too (a native disclosure).
  await nav.locator("summary", { hasText: "[BOʻLIM] siyosatlar" }).focus();
  await page.keyboard.press("Enter");
  await expect(deep).toBeVisible();
  // A first-level section folds.
  await click(page, nav.locator("summary", { hasText: "DevOps" }));
  await expect(nav.getByRole("link", { name: "Git", exact: true })).toBeHidden();

  await click(page, deep);
  await expect(page).toHaveURL(`/uz/docs/${DEEP}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("[SAHIFA] default deny");
  // On its own page the path to it is open, and the breadcrumb names every section above.
  await expect(tree(page).locator('[aria-current="page"]')).toHaveText("[SAHIFA] default deny");
  await expect(tree(page).locator('[aria-current="page"]')).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sahifa yoʻli" })).toHaveText(
    /Darsliklar.*Xavfsizlik.*\[BOʻLIM\] tarmoq.*\[BOʻLIM\] siyosatlar.*\[SAHIFA\] default deny/,
  );
  // The neighbours follow the tree's order.
  await expect(page.getByRole("link", { name: "Oldingi sahifa: Secretlar" })).toHaveAttribute(
    "href",
    "/uz/docs/xavfsizlik/secretlar",
  );
  await expect(page.getByRole("link", { name: "Keyingi sahifa: Linux buyruqlari" })).toBeVisible();
  errors.expectNone();
});

test("an old address and another language's address redirect for good", async ({ page }) => {
  const get = (path: string) => page.request.get(path, { maxRedirects: 0 });
  // The address the page had before it was renamed.
  const old = await get("/uz/docs/kubernetes-asoslari/pod-haqida");
  expect(old.status()).toBe(308);
  expect(old.headers().location).toBe(`/uz/docs/${POD.uz.path}`);
  // The Uzbek address under /ru: the page's Russian address.
  const other = await get(`/ru/docs/${POD.uz.path}`);
  expect(other.status()).toBe(308);
  expect(other.headers().location).toBe(`/ru/docs/${POD.ru.path}`);
  // An old address in another language lands on that language's current one.
  const both = await get("/en/docs/kubernetes-asoslari/pod-haqida");
  expect(both.headers().location).toBe(`/en/docs/${POD.en.path}`);
  // A page without a translation keeps its Uzbek address in every language.
  expect((await get(`/ru/docs/${SAMPLE}`)).status()).toBe(200);

  await page.goto("/uz/docs/kubernetes-asoslari/pod-haqida");
  await expect(page).toHaveURL(`/uz/docs/${POD.uz.path}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pod nima?");

  // No such page, a path deeper than the tree, a segment that cannot be a slug.
  for (const path of ["yoq/sahifa", "a/b/c/d/e", "kubernetes-asoslari/Pod_Nima"]) {
    expect((await get(`/uz/docs/${path}`)).status(), path).toBe(404);
  }
});

test("the language switcher keeps the page: it opens the page's address in that language", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto(`/uz/docs/${POD.uz.path}`);
  // No stop at the Uzbek address under the new language on the way.
  const seen: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) seen.push(new URL(frame.url()).pathname);
  });
  for (const [locale, name] of [
    ["ru", "Русский"],
    ["en", "English"],
    ["uz", "Oʻzbekcha"],
  ] as const) {
    await click(page, page.locator("header").getByRole("button", { name: /Til|Язык|Language/ }));
    await click(page, page.getByRole("menuitemradio", { name }));
    await expect(page).toHaveURL(`/${locale}/docs/${POD[locale].path}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(POD[locale].title);
  }
  expect(seen).not.toContain(`/ru/docs/${POD.uz.path}`);
  expect(seen).not.toContain(`/en/docs/${POD.ru.path}`);

  // The page says its addresses to search engines too.
  for (const locale of locales) {
    await expect(page.locator(`link[rel="alternate"][hreflang="${locale}"]`)).toHaveAttribute(
      "href",
      `${WEB_URL}/${locale}/docs/${POD[locale].path}`,
    );
  }
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${WEB_URL}/uz/docs/${POD.uz.path}`,
  );
  errors.expectNone();
});

test("last updated and the edit history", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`/uz/docs/${POD.uz.path}`);
  await expect(main(page).getByText("Yangilangan: 20.12.2026")).toBeVisible();
  const history = main(page).locator("details", { hasText: "Tahrirlar tarixi" });
  const items = history.getByRole("listitem");
  await expect(items.first()).toBeHidden();
  await click(page, history.locator("summary"));
  await expect(items).toHaveText([
    "3-tahrir · 20.12.2026",
    "2-tahrir · 15.12.2026",
    "1-tahrir · 10.12.2026",
  ]);
  // In another language: its words and its date format.
  await page.goto(`/en/docs/${POD.en.path}`);
  await expect(main(page).getByText("Last updated: 20/12/2026")).toBeVisible();
  await click(page, main(page).locator("summary", { hasText: "Edit history" }));
  await expect(main(page).locator("details li").first()).toHaveText("Revision 3 · 20/12/2026");
  errors.expectNone();
});

test("search: results with an excerpt, nothing found, a failing search", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`/uz/docs/${POD.uz.path}`);
  const field = page.getByRole("searchbox", { name: "Darsliklardan qidirish" });
  await field.fill("Pod");
  await field.press("Enter");
  await expect(page).toHaveURL("/uz/docs/search?q=Pod");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qidiruv: «Pod»");
  await expect(page).toHaveTitle(/Qidiruv: «Pod»/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  // The field keeps what was searched for.
  await expect(page.getByRole("searchbox", { name: "Darsliklardan qidirish" })).toHaveValue("Pod");
  const results = page.getByRole("list", { name: "Qidiruv natijalari" }).getByRole("listitem");
  await expect(page.locator("main [role=status]")).toHaveText("3 ta natija");
  await expect(results).toHaveCount(3);
  const first = results.filter({ hasText: "Pod nima?" });
  await expect(first).toContainText("Kubernetes asoslari");
  await expect(first).toContainText("Kubernetesʼdagi eng kichik ishga tushiriladigan birlik");
  // A page three sections deep names them all.
  await expect(results.filter({ hasText: "Pod Security" })).toContainText("Xavfsizlik");
  await click(page, first.getByRole("link", { name: "Pod nima?" }));
  await expect(page).toHaveURL(`/uz/docs/${POD.uz.path}`);

  // The search is the server's: it finds words of the text, in the page's language.
  await page.goto("/ru/docs/search?q=securityContext");
  const found = page.getByRole("list", { name: "Результаты поиска" }).getByRole("listitem");
  await expect(found).toHaveCount(1);
  await expect(found.getByRole("link")).toHaveAttribute("href", `/ru/docs/${POD.ru.path}`);
  await expect(found).toHaveAttribute("lang", "ru");

  await page.goto("/uz/docs/search?q=hech-narsa-yoq");
  await expect(page.locator("main [role=status]")).toHaveText(
    "Hech narsa topilmadi. Boshqa soʻz bilan urinib koʻring.",
  );
  await expect(page.getByRole("list", { name: "Qidiruv natijalari" })).toHaveCount(0);

  await page.goto("/uz/docs/search?q=a");
  await expect(page.locator("main [role=status]")).toHaveText("Kamida 2 ta belgi kiriting.");
  await page.goto("/uz/docs/search");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Darsliklardan qidirish");
  await expect(page.locator("main [role=status]")).toHaveText("Qidirish uchun soʻz kiriting.");
  errors.expectNone();

  // The API fails, or refuses for a minute: the page stays, with the tree and the field.
  const failed = await page.goto("/uz/docs/search?q=e2e-xato");
  expect(failed?.status()).toBe(200);
  await expect(page.locator("main [role=alert]")).toHaveText(
    "Qidiruv hozir ishlamayapti. Birozdan soʻng qayta urinib koʻring.",
  );
  await expect(tree(page).getByRole("link", { name: "Pod nima?" })).toBeVisible();
  await page.goto("/uz/docs/search?q=e2e-limit");
  await expect(page.locator("main [role=alert]")).toHaveText(
    "Soʻrovlar juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring.",
  );
});

test("docs home: the search and every section with its pages", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/uz/docs");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Darsliklar");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Kubernetes asoslari",
    "Xavfsizlik",
    "DevOps",
  ]);
  const field = page.getByRole("searchbox", { name: "Darsliklardan qidirish" });
  await field.fill("rbac");
  await field.press("Enter");
  await expect(page).toHaveURL("/uz/docs/search?q=rbac");
  await expect(page.getByRole("list", { name: "Qidiruv natijalari" }).getByRole("link")).toHaveText(
    "RBAC",
  );
  await page.goto("/ru/docs");
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("[RU] Kubernetes");
  await click(page, page.getByRole("link", { name: "[RU] Pod" }));
  await expect(page).toHaveURL(`/ru/docs/${POD.ru.path}`);
  errors.expectNone();
});

test("comments stay with the page in every language and at its old address's key", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `/docs/${POD.uz.path}`, lands: `/uz/docs/${POD.uz.path}` });
  await page.getByRole("textbox", { name: "Izohingiz" }).fill("Tree boʻyicha izoh");
  await click(page, page.getByRole("button", { name: "Yuborish" }));
  await expect(main(page).getByText("Tree boʻyicha izoh")).toBeVisible();
  // The same page in Russian has another address and the same comments.
  await page.goto(`/ru/docs/${POD.ru.path}`);
  await expect(main(page).getByText("Tree boʻyicha izoh")).toBeVisible();
  // Another page has its own.
  await page.goto(`/uz/docs/${SAMPLE}`);
  await expect(main(page).getByText("Tree boʻyicha izoh")).toHaveCount(0);
  errors.expectNone();
});

test("outline and copy buttons work on a docs page", async ({ page, context }) => {
  const errors = watchErrors(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`/uz/docs/${SAMPLE}`);
  const current = outline(page).locator('[aria-current="location"]');
  await expect(current).toHaveText("[BOʻLIM] 1: matn");
  await page.evaluate(() => document.getElementById("jadval")!.scrollIntoView());
  await expect(current).toHaveText("[BOʻLIM] 3: jadval va tablar");
  const terminal = main(page).locator('[data-block="terminal"]');
  await click(page, terminal.getByRole("button", { name: "Buyruqlarni nusxalash" }));
  await expect(terminal.locator("[aria-live]")).toHaveText("Nusxalandi");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "kubectl apply -f pod.yaml\nkubectl get pods",
  );
  errors.expectNone();
});

test("the sitemap lists the docs pages at their address in each language", async ({ page }) => {
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${WEB_URL}/uz/docs</loc>`);
  for (const locale of locales) {
    expect(sitemap).toContain(`<loc>${WEB_URL}/${locale}/docs/${POD[locale].path}</loc>`);
    expect(sitemap).toContain(`<loc>${WEB_URL}/${locale}/docs/${DEEP}</loc>`);
  }
  expect(sitemap).toContain(`hreflang="ru" href="${WEB_URL}/ru/docs/${POD.ru.path}"`);
  // An old address, a Uzbek address under another language and the search are not listed.
  expect(sitemap).not.toContain("pod-haqida");
  expect(sitemap).not.toContain(`/ru/docs/${POD.uz.path}`);
  expect(sitemap).not.toContain("/docs/search");
});

test("print: the article alone, without the tree, the outline and the comments", async ({
  page,
}) => {
  await page.goto(`/uz/docs/${SAMPLE}`);
  await expect(tree(page)).toBeVisible();
  await page.emulateMedia({ media: "print" });
  for (const hidden of [
    tree(page),
    outline(page),
    page.locator("body > div header").first(),
    page.locator("footer"),
    page.locator("section[aria-labelledby=comments]"),
    page.getByRole("navigation", { name: "Sahifa yoʻli" }),
    main(page).locator("details"),
  ]) {
    await expect(hidden).toBeHidden();
  }
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(main(page).getByText("Yangilangan: 20.12.2026")).toBeVisible();
  const pre = main(page).locator('[data-block="code"] pre').nth(1);
  await expect(pre).toHaveCSS("white-space", "pre-wrap");
  expect(await pre.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(
    await main(page)
      .getByRole("link", { name: "[TASHQI HAVOLA]" })
      .evaluate((link) => getComputedStyle(link, "::after").content),
  ).toBe('" (https://kubernetes.io/docs/home/)"');
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

for (const width of [1440, 390]) {
  test(`nothing moves while a docs page loads @${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [POD.uz.path, SAMPLE]) {
      await page.goto(`/uz/docs/${path}`);
      await expect(outline(page).locator('[aria-current="location"]')).toHaveCount(1);
      expect(await layoutShift(page), path).toBeLessThan(0.02);
    }
  });
}

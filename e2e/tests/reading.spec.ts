import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import en from "../../apps/web/messages/en.json" with { type: "json" };
import ru from "../../apps/web/messages/ru.json" with { type: "json" };
import uz from "../../apps/web/messages/uz.json" with { type: "json" };
import {
  charactersPerLine,
  click,
  expectAccessible,
  layoutShift,
  runningAnimations,
  sentenceOf,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * The reading layout of a text lesson (step 21): the fixture's text lesson holds every block of
 * the reading set, five sections and the lesson's metadata (e2e/api/reading.ts, learner.ts).
 */
const LESSON = "/learn/pod-security-standards/capabilities";
const messages = { uz, ru, en } as const;
const BLOCKS = [
  "heading",
  "code",
  "terminal",
  "callout",
  "table",
  "tabs",
  "quiz",
  "labLink",
  "visual",
  "video",
] as const;
const MANIFEST =
  "apiVersion: v1\nkind: Pod\nmetadata:\n  name: web\nspec:\n  containers:\n  - name: nginx\n    image: nginx:1.27\n    ports:\n    - containerPort: 80";

const article = (page: Page) => page.locator("article[data-reading-page]");
const outline = (page: Page) => page.locator('nav[aria-labelledby="toc"]');
const topOf = (page: Page, id: string) =>
  page.evaluate((anchor) => document.getElementById(anchor)!.getBoundingClientRect().top, id);

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test(`lesson ${locale} @${width}: every block, the lesson's facts, accessible, no overflow`, async ({
      page,
    }) => {
      const errors = watchErrors(page);
      const t = messages[locale as Locale];
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, { to: LESSON, locale });
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const text = article(page);

      for (const type of BLOCKS) {
        await expect(text.locator(`[data-block="${type}"]`).first(), type).toBeVisible();
      }
      await expect(text.getByRole("img", { name: "[RASM TAVSIFI]" })).toBeVisible();
      // Rich text: formatting is kept, and an unsafe address is text without a link.
      await expect(text.locator("strong", { hasText: "[QALIN]" })).toBeVisible();
      await expect(text.getByRole("link", { name: "[TASHQI HAVOLA]" })).toHaveAttribute(
        "href",
        "https://kubernetes.io/docs/home/",
      );
      await expect(text.getByText("[XAVFLI HAVOLA]")).toBeVisible();
      await expect(text.getByRole("link", { name: "[XAVFLI HAVOLA]" })).toHaveCount(0);
      expect(await page.locator('a[href^="javascript:"]').count()).toBe(0);
      // The callouts say their kind in words.
      for (const variant of ["note", "warning", "security"] as const) {
        await expect(text.locator(`[data-variant="${variant}"]`)).toContainText(
          t.reading.callout[variant],
        );
      }

      // The lesson's facts, in the page's language.
      for (const title of [
        t.lesson.goals,
        t.lesson.prerequisites,
        t.lesson.relatedLabs,
        t.reading.sources,
      ]) {
        await expect(
          text.getByRole("heading", { level: 2, name: title, exact: true }),
        ).toBeVisible();
      }
      await expect(text.getByText("[MAQSAD] 2")).toBeVisible();
      await expect(text.locator("[data-sources] a")).toHaveAttribute(
        "href",
        "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/",
      );
      await expect(text.getByText("kubectl [VERSIYA]")).toBeVisible();
      await expect(text.getByText(t.reading.toolVersions)).toBeVisible();
      // The text is Uzbek: the other languages say so, and the content carries its language.
      await expect(text.getByText(t.reading.fallback)).toHaveCount(locale === "uz" ? 0 : 1);
      await expect(text.locator("[data-reading]")).toHaveAttribute("lang", "uz");
      await expect(outline(page).getByRole("link")).toHaveCount(6);
      await expect(page.locator("[data-time-left]")).toBeVisible();

      // The wide table and the long command scroll inside their boxes at 390 px.
      if (width === 390) {
        const table = text.locator('[data-block="table"] [role="region"]');
        expect(await table.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
        const code = text.locator('[data-block="code"] pre').nth(1);
        expect(await code.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      }
      await page.evaluate(() => document.fonts.ready);
      await expectAccessible(page, width);
      errors.expectNone();
    });
  }
}

test("the reading column holds 65 to 75 characters a line", async ({ page }) => {
  await signIn(page, { to: LESSON });
  expect(await charactersPerLine(article(page), sentenceOf(uz))).toBeGreaterThanOrEqual(65);
  expect(await charactersPerLine(article(page), sentenceOf(uz))).toBeLessThanOrEqual(75);
});

test("copy buttons: the code as written, a terminal's commands without its output", async ({
  page,
  context,
}) => {
  const errors = watchErrors(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page, { to: LESSON });
  const text = article(page);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());

  const code = text.locator('[data-block="code"]').first();
  await expect(code.locator("figcaption")).toContainText("pod.yaml");
  await expect(code.locator("figcaption")).toContainText("yaml");
  const copyCode = code.getByRole("button", { name: "Kodni nusxalash" });
  await expect(copyCode).toHaveText("Nusxalash");
  const before = await copyCode.boundingBox();
  const height = (await code.boundingBox())!.height;
  await click(page, copyCode);
  await expect(code.locator("[aria-live]")).toHaveText("Nusxalandi");
  expect(await clipboard()).toBe(MANIFEST);
  // The confirmation takes the label's place: neither the button nor the block changes size.
  const after = await copyCode.boundingBox();
  expect([after?.width, after?.height]).toEqual([before?.width, before?.height]);
  expect((await code.boundingBox())!.height).toBe(height);

  const terminal = text.locator('[data-block="terminal"]');
  await click(page, terminal.getByRole("button", { name: "Buyruqlarni nusxalash" }));
  await expect(terminal.locator("[aria-live]")).toHaveText("Nusxalandi");
  expect(await clipboard()).toBe("kubectl apply -f pod.yaml\nkubectl get pods");
  // The prompt is drawn but is not part of a selection.
  const prompt = terminal.locator('[data-line="command"] > span').first();
  await expect(prompt).toHaveText("$");
  await expect(prompt).toHaveCSS("user-select", "none");
  await expect(terminal.locator('[data-line="output"]').first()).toHaveText("pod/web created");
  errors.expectNone();
});

test("outline: marks the section the reader is at, and its links go there", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: LESSON });
  const links = outline(page).getByRole("link");
  await expect(links).toHaveText([
    "[BOʻLIM] 1: matn",
    "[KICHIK BOʻLIM] eslatmalar",
    "[BOʻLIM] 2: kod",
    "[BOʻLIM] 3: jadval va tablar",
    "[BOʻLIM] 4: amaliyot",
    "[BOʻLIM] 5: rasm",
  ]);
  const current = outline(page).locator('[aria-current="location"]');
  // Before the first heading is reached the first one is marked (as on the Docs board).
  await expect(current).toHaveText("[BOʻLIM] 1: matn");
  // The headings have their anchors and a link each.
  await expect(article(page).locator("h2#kod")).toHaveText("[BOʻLIM] 2: kod");
  await expect(article(page).locator("h3#eslatmalar")).toBeVisible();
  await expect(
    article(page).getByRole("link", { name: "Boʻlimga havola: [BOʻLIM] 2: kod" }),
  ).toHaveAttribute("href", "#kod");

  for (const [id, title] of [
    ["kod", "[BOʻLIM] 2: kod"],
    ["amaliyot", "[BOʻLIM] 4: amaliyot"],
    ["eslatmalar", "[KICHIK BOʻLIM] eslatmalar"],
  ] as const) {
    await page.evaluate((anchor) => document.getElementById(anchor)!.scrollIntoView(), id);
    await expect(current).toHaveText(title);
    await expect(current).toHaveCount(1);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(current).toHaveText("[BOʻLIM] 5: rasm");

  await click(page, links.nth(3));
  await expect(page).toHaveURL(/#jadval$/);
  await expect(current).toHaveText("[BOʻLIM] 3: jadval va tablar");
  expect(Math.abs((await topOf(page, "jadval")) - 24)).toBeLessThan(4);
  errors.expectNone();
});

test("tabs: arrow keys, Home and End move and open; Tab goes on to the panel", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: LESSON });
  const tabs = article(page).locator('[data-block="tabs"]');
  const tab = tabs.getByRole("tab");
  const panel = tabs.getByRole("tabpanel");
  await expect(tab).toHaveText(["kubectl", "YAML", "[TAB] 3"]);
  await expect(panel).toHaveCount(1);
  await expect(panel).toContainText("[TAB 1 MATNI]");

  await click(page, tab.first());
  await expect(tab.first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tab.nth(1)).toBeFocused();
  await expect(tab.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tab.first()).toHaveAttribute("tabindex", "-1");
  await expect(panel).toContainText("[TAB 2 MATNI]");
  await expect(panel).toHaveAccessibleName("YAML");
  await page.keyboard.press("End");
  await expect(panel).toContainText("[TAB 3 MATNI]");
  await page.keyboard.press("ArrowRight");
  await expect(tab.first()).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(tab.nth(2)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tab.first()).toHaveAttribute("aria-selected", "true");
  // One stop in the Tab order: the next one is the open panel.
  await page.keyboard.press("Tab");
  await expect(panel).toBeFocused();
  await expect(panel).toContainText("[TAB 1 MATNI]");
  // A mouse click opens a tab too.
  await click(page, tab.nth(1));
  await expect(panel).toContainText("[TAB 2 MATNI]");
  errors.expectNone();
});

test("resume: the lesson opens at the heading the reader was at, without taking the focus", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: LESSON });
  const hint = page.locator("[data-resume-hint]");
  await expect(hint).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // Reading on: the heading is saved after a short stay there (a Server Action).
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().includes(LESSON),
  );
  await page.evaluate(() => document.getElementById("jadval")!.scrollIntoView());
  expect((await saved).ok()).toBe(true);

  await page.goto(`/uz${LESSON}`);
  await expect(hint).toContainText("Oxirgi oʻqigan joyingizdan davom etyapsiz.");
  expect(Math.abs((await topOf(page, "jadval")) - 24)).toBeLessThan(4);
  // The focus stays where a new page has it: nothing was focused for the reader.
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
  // The jump is not animated.
  expect(await runningAnimations(page)).toEqual([]);

  await click(page, hint.getByRole("button", { name: "Boshidan oʻqish" }));
  await expect(hint).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // An address with its own anchor wins over the saved one, and nothing claims otherwise.
  await page.goto(`/uz${LESSON}#kod`);
  await expect(hint).toHaveCount(0);
  expect(Math.abs((await topOf(page, "kod")) - 24)).toBeLessThan(4);

  // The line can simply be closed.
  await page.goto(`/uz${LESSON}`);
  await click(page, hint.getByRole("button", { name: "Yopish" }));
  await expect(hint).toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  errors.expectNone();
});

test("mark done: the lesson counts, and the time left in the course goes down", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: LESSON });
  const left = page.locator("[data-time-left]");
  // Two videos (440 s, 356 s) and this text (a minute) are not done yet.
  await expect(left).toHaveText("Kurs oxirigacha taxminan 15 daqiqa");
  // A prerequisite the learner has done, and one they have not.
  const needed = article(page).locator("li[data-done]");
  await expect(needed).toHaveCount(2);
  await expect(needed.first()).toHaveAttribute("data-done", "true");
  await expect(needed.first()).toContainText("runAsNonRoot va runAsUser (tugatilgan)");
  await expect(needed.nth(1)).toHaveAttribute("data-done", "false");
  await expect(needed.nth(1)).toContainText("(tugatilmagan)");
  await expect(needed.first().getByRole("link")).toHaveAttribute(
    "href",
    "/uz/learn/pod-security-standards/runasnonroot-va-runasuser",
  );

  await click(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  await expect(page.getByText("✓ Dars tugatildi")).toBeVisible();
  await expect(left).toHaveText("Kurs oxirigacha taxminan 14 daqiqa");
  await expect(page.getByRole("link", { name: /^Keyingi:/ })).toBeFocused();
  errors.expectNone();
});

test("a quiz card opens the quiz of the course; the neighbours lead on", async ({ page }) => {
  await signIn(page, { to: LESSON });
  const text = article(page);
  await expect(text.locator('[data-block="quiz"]')).toContainText("Modul testi");
  await expect(text.getByRole("link", { name: "Testni ochish" })).toHaveAttribute(
    "href",
    "/uz/learn/pod-security-standards/modul-testi",
  );
  await expect(text.getByRole("link", { name: "Lablarni ochish" })).toHaveAttribute(
    "href",
    "/uz/play",
  );
  // The recording is framed in a box that has its shape before the player loads.
  const frame = text.locator('[data-block="video"] iframe');
  await expect(frame).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/abcDEF12345");
  await expect(text.getByRole("link", { name: "← Oldingi dars" })).toBeVisible();
});

test("a video lesson keeps its layout: no reading column, no outline", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/learn/pod-security-standards/privileged-baseline-restricted" });
  await expect(page.getByRole("button", { name: "Darsni tugatdim" })).toBeVisible();
  await expect(page.locator("[data-reading-page]")).toHaveCount(0);
  await expect(outline(page)).toHaveCount(0);
  await expect(page.locator("[data-time-left]")).toBeVisible();
  errors.expectNone();
});

test("print: the text alone, black on white, code wrapped, links with their address", async ({
  page,
}) => {
  await signIn(page, { to: LESSON });
  await expect(outline(page)).toBeVisible();
  await page.emulateMedia({ media: "print" });
  // The course sidebar, the lesson bar, the outline, the neighbours and the comments are left out.
  for (const hidden of [
    page.locator("aside"),
    page.locator("main > header"),
    outline(page),
    page.locator("section[aria-labelledby=comments]"),
    page.getByRole("link", { name: "← Oldingi dars" }),
    article(page).getByRole("button", { name: "Kodni nusxalash" }).first(),
  ]) {
    await expect(hidden).toBeHidden();
  }
  const text = article(page);
  await expect(text.locator("h2#kod")).toBeVisible();
  const pre = text.locator('[data-block="code"] pre').nth(1);
  await expect(pre).toHaveCSS("white-space", "pre-wrap");
  expect(await pre.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Every tab's panel is printed, under its label.
  await expect(text.locator('[data-block="tabs"] [role="tabpanel"]')).toHaveCount(3);
  await expect(text.getByText("[TAB 3 MATNI]")).toBeVisible();
  // A link shows where it leads; an anchor inside the page does not.
  const after = (name: string) =>
    text.getByRole("link", { name }).evaluate((link) => getComputedStyle(link, "::after").content);
  expect(await after("[TASHQI HAVOLA]")).toBe('" (https://kubernetes.io/docs/home/)"');
  expect(await after("Configure a Security Context for a Pod or Container")).toBe(
    '" (https://kubernetes.io/docs/tasks/configure-pod-container/security-context/)"',
  );
  // An anchor inside the page has no address to show.
  expect(
    await text.locator('a[href="#kod"]').evaluate((a) => getComputedStyle(a, "::after").content),
  ).not.toContain("#kod");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(text.locator("[data-reading] > p").first()).toHaveCSS("color", "rgb(17, 17, 17)");
});

for (const width of [1440, 390]) {
  test(`nothing moves while the lesson loads @${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, { to: LESSON });
    await page.goto(`/uz${LESSON}`);
    await expect(outline(page).locator('[aria-current="location"]')).toHaveCount(1);
    expect(await layoutShift(page)).toBeLessThan(0.02);
  });
}

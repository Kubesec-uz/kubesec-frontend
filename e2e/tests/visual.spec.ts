import { readFileSync } from "node:fs";
import { locales, type Locale } from "@kubesec/i18n";
import { resolveLesson, type VisualData } from "@kubesec/visual-lesson/document";
import { expect, test, type Page } from "@playwright/test";
import { load } from "js-yaml";
import en from "../../apps/web/messages/en.json" with { type: "json" };
import ru from "../../apps/web/messages/ru.json" with { type: "json" };
import uz from "../../apps/web/messages/uz.json" with { type: "json" };
import { SECOND_LESSON, VISUAL_COURSE, VISUAL_LESSON } from "../api/visual.ts";
import { API_URL } from "./env.ts";
import { click, signIn, watchErrors } from "./helpers.ts";

/**
 * Visual lessons for readers (step 21): the standalone page, the lesson of a course, and the
 * picture inside a text. The lesson is kubesec-backend's NetworkPolicy file; what the page shows
 * is compared with the file, in Uzbek, Russian and English.
 */

const messages = { uz, ru, en };
const FILE = new URL(
  "../../packages/visual-lesson/test/fixtures/network-policy.yaml",
  import.meta.url,
);
const { data } = load(readFileSync(FILE, "utf8")) as { data: VisualData };
const lessonIn = (locale: Locale) => resolveLesson("network-policy", data, locale);

const PUBLIC = "/visual/network-policy";
const LESSON = `/learn/${VISUAL_COURSE}/${VISUAL_LESSON.slug}`;

const player = (page: Page) => page.locator("[data-visual-player]").first();
const stepOf = (page: Page) => player(page).getAttribute("data-step").then(Number);
const pills = (page: Page) => player(page).getByRole("navigation").getByRole("listitem");
const picture = (page: Page) => player(page).getByRole("img");
const stepTitle = (page: Page) => player(page).locator("[data-step-panel]").getByRole("heading");

/** The picture's accessible description: the `desc` its `aria-describedby` names. */
const described = (page: Page) =>
  picture(page).evaluate(
    (svg) => document.getElementById(svg.getAttribute("aria-describedby") ?? "")?.textContent,
  );

for (const locale of locales) {
  test(`${locale}: the public page shows the lesson and steps with the keyboard`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const lesson = lessonIn(locale);
    const t = messages[locale].visual;
    const total = lesson.steps.length;
    await page.goto(`/${locale}${PUBLIC}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1, name: lesson.title })).toBeVisible();
    await expect(page.getByText(lesson.summary)).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(lesson.title));

    // Step 1: number, title, points, code, the legend, the goals.
    const first = lesson.steps[0]!;
    await expect(stepTitle(page)).toHaveText(first.title);
    await expect(
      player(page).getByText(t.stepOf.replace("{step}", "1").replace("{total}", String(total))),
    ).toBeVisible();
    await expect(player(page).getByText(first.points[0]!)).toBeVisible();
    await expect(player(page).locator("pre")).toHaveText(first.code!.text);
    await expect(player(page).getByRole("list", { name: t.legend.title })).toContainText(
      t.legend.blocked,
    );
    await expect(player(page).getByRole("heading", { name: t.goals })).toBeVisible();
    await expect(picture(page)).toHaveAccessibleName(t.picture.replace("{title}", first.title));
    expect(await described(page)).toBe(first.description);

    // The arrows move while the focus is in the player; the description follows the step.
    const live = player(page).locator("[aria-live='polite']");
    await expect(live).toHaveText("");
    await pills(page).nth(0).getByRole("button").focus();
    await page.keyboard.press("ArrowRight");
    expect(await stepOf(page)).toBe(1);
    const second = lesson.steps[1]!;
    await expect(stepTitle(page)).toHaveText(second.title);
    expect(await described(page)).toBe(second.description);
    await expect(live).toContainText(second.title);
    await expect(live).toContainText(second.description);
    await expect(pills(page).nth(1).getByRole("button")).toHaveAttribute("aria-current", "step");
    // The wall of step 2 and its blocked paths, said without colour: dashes and a cross.
    await expect(picture(page).locator('[data-wall="team-a"]')).toHaveAttribute(
      "data-shown",
      "true",
    );
    await expect(picture(page).locator('[data-link="fe-be"]')).toHaveAttribute(
      "data-state",
      "blocked",
    );
    await expect(picture(page).locator('[data-link="fe-be"] path').first()).toHaveAttribute(
      "stroke-dasharray",
      "8 7",
    );

    await page.keyboard.press("End");
    expect(await stepOf(page)).toBe(total - 1);
    expect(await described(page)).toBe(lesson.steps[total - 1]!.description);
    await page.keyboard.press("ArrowRight");
    expect(await stepOf(page)).toBe(total - 1);
    await page.keyboard.press("Home");
    expect(await stepOf(page)).toBe(0);
    await page.keyboard.press("ArrowLeft");
    expect(await stepOf(page)).toBe(0);

    // The focus is visible on the step button.
    const outline = await pills(page)
      .nth(0)
      .getByRole("button")
      .evaluate((button) => getComputedStyle(button).outlineStyle);
    expect(outline).not.toBe("none");

    // Outside the player the arrows are the page's.
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("ArrowRight");
    expect(await stepOf(page)).toBe(0);

    // The sources of the lesson and the day they were checked.
    const sources = page.locator("[data-visual-sources]");
    await expect(sources.getByRole("link").first()).toHaveAttribute("href", data.sources![0]!.url);
    // Nobody is signed in: nothing is reported, and there is no completion text.
    await page.keyboard.press("Tab");
    await click(
      page,
      pills(page)
        .nth(total - 1)
        .getByRole("button"),
    );
    expect(await stepOf(page)).toBe(total - 1);
    await expect(player(page).locator("[data-completed]")).toHaveCount(0);
    // The lab card of the last step leads to the lab catalogue.
    await expect(player(page).locator("[data-lab-card]")).toHaveAttribute(
      "href",
      `/${locale}/play`,
    );
    errors.expectNone();
  });
}

test("390 px: the step buttons do not overlap and the current step is named below them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const locale of locales) {
    const lesson = lessonIn(locale);
    await page.goto(`/${locale}${PUBLIC}`);
    await expect(pills(page)).toHaveCount(lesson.steps.length);
    const boxes = await pills(page).evaluateAll((items) =>
      items.map((item) => {
        const { left, right, top, bottom } = item.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
    for (const [i, a] of boxes.entries()) {
      expect(a.right - a.left, `button ${i + 1} is wide enough to tap`).toBeGreaterThanOrEqual(44);
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(390);
      for (const b of boxes.slice(i + 1)) {
        const apart =
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        expect(apart, `${locale}: buttons overlap`).toBe(true);
      }
    }
    // The names are still read out, and the current one is written under the numbers.
    await expect(pills(page).nth(1).getByRole("button")).toHaveAccessibleName(
      `2 ${lesson.steps[1]!.short}`,
    );
    await click(page, pills(page).nth(2).getByRole("button"));
    await expect(player(page).locator("[data-current-step]")).toHaveText(
      `3. ${lesson.steps[2]!.short}`,
    );
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth, `${locale}: horizontal overflow`).toBeLessThanOrEqual(390);
    // The code scrolls inside its own box.
    const pre = player(page).locator("pre");
    expect((await pre.boundingBox())!.width).toBeLessThanOrEqual(390);
  }
});

test.describe("motion", () => {
  const transitions = (page: Page) =>
    picture(page)
      .locator("[data-link], [data-node], [data-wall]")
      .evaluateAll((elements) =>
        elements.map((el) => {
          const style = getComputedStyle(el);
          return style.transitionProperty === "none" ? "none" : style.transitionDuration;
        }),
      );

  test("with reduced motion a step is drawn at once", async ({ page }) => {
    // The suite asks for reduced motion (playwright.config.ts).
    await page.goto(`/uz${PUBLIC}`);
    const durations = await transitions(page);
    expect(durations.length).toBeGreaterThan(10);
    expect(new Set(durations)).toEqual(new Set(["none"]));
    await click(page, pills(page).nth(1).getByRole("button"));
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  test("without it the states fade", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await context.newPage();
    await page.goto(`/uz${PUBLIC}`);
    expect(new Set(await transitions(page))).toEqual(new Set(["0.32s"]));
    await context.close();
  });
});

test("a visual lesson nobody may read without an account is a 404", async ({ page }) => {
  for (const path of [
    "/uz/visual/rbac-kirish",
    "/uz/visual/no-such-lesson",
    "/uz/visual/Not_A_Slug",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});

for (const locale of locales) {
  test(`${locale}: the lesson of a course reports completion once, on the last step`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const lesson = lessonIn(locale);
    const t = messages[locale];
    const total = lesson.steps.length;
    const user = await signIn(page, { to: LESSON, locale });
    const completions = async () => {
      const answer = await page.request.get(
        `${API_URL}/e2e/visual?user=${encodeURIComponent(user)}`,
      );
      return ((await answer.json()) as { completions: number }).completions;
    };

    await expect(page.getByRole("heading", { level: 2, name: lesson.title })).toBeVisible();
    // The course navigation stays; the lesson has no "I finished the lesson" button.
    await expect(page.getByRole("link", { name: /RBAC: kirish/ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: t.lesson.complete })).toHaveCount(0);
    await expect(player(page).locator("[data-lab-card]")).toHaveCount(0);
    expect(await completions()).toBe(0);

    // Up to the step before the last: nothing is reported.
    for (let i = 1; i < total - 1; i += 1) {
      await click(page, player(page).getByRole("button", { name: t.visual.next }));
      expect(await stepOf(page)).toBe(i);
    }
    expect(await completions()).toBe(0);
    const goals = player(page).locator("[data-goals] li");
    expect(
      await goals.evaluateAll((all) => all.filter((g) => g.dataset.learned === "true").length),
    ).toBeLessThan(lesson.goals.length);

    await click(page, player(page).getByRole("button", { name: t.visual.next }));
    expect(await stepOf(page)).toBe(total - 1);
    await expect(player(page).locator("[data-completed]")).toHaveText(t.visual.completed);
    await expect.poll(completions).toBe(1);
    await expect(player(page).locator("[data-lab-card]")).toContainText(
      "NetworkPolicy: default-deny",
    );
    await expect(goals).toHaveCount(lesson.goals.length);
    expect(await goals.evaluateAll((all) => all.every((g) => g.dataset.learned === "true"))).toBe(
      true,
    );
    await expect(player(page).getByRole("button", { name: t.visual.next })).toBeDisabled();

    // Going back and to the end again reports nothing more.
    await click(page, pills(page).nth(0).getByRole("button"));
    await click(
      page,
      pills(page)
        .nth(total - 1)
        .getByRole("button"),
    );
    await pills(page).nth(0).getByRole("button").focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("End");
    expect(await stepOf(page)).toBe(total - 1);
    expect(await completions()).toBe(1);

    // Opened again, the lesson counts already: the last step reports nothing.
    await page.reload();
    await expect(player(page).locator("[data-completed]")).toHaveText(t.visual.completed);
    await click(
      page,
      pills(page)
        .nth(total - 1)
        .getByRole("button"),
    );
    expect(await stepOf(page)).toBe(total - 1);
    expect(await completions()).toBe(1);
    errors.expectNone();
  });
}

test("a lesson that lacks the reader's language is shown in Uzbek as a whole, and says so", async ({
  page,
}) => {
  // The course's second visual lesson has no English.
  await signIn(page, { to: `/learn/${VISUAL_COURSE}/${SECOND_LESSON.slug}`, locale: "en" });
  await expect(page.getByRole("note").filter({ hasText: en.visual.fallback })).toBeVisible();
  const title = page.getByRole("heading", { level: 2, name: "RBAC: kirish" });
  await expect(title).toHaveAttribute("lang", "uz");
  await expect(stepTitle(page)).toHaveAttribute("lang", "uz");
  await expect(picture(page)).toHaveAttribute("lang", "uz");
  // The player's own words stay English.
  await expect(player(page).getByRole("button", { name: en.visual.next })).toBeVisible();

  // The same lesson in Russian, which it has.
  await page.goto(`/ru/learn/${VISUAL_COURSE}/${SECOND_LESSON.slug}`);
  await expect(page.getByRole("heading", { level: 2, name: "RBAC: введение" })).toBeVisible();
  await expect(page.getByRole("note").filter({ hasText: ru.visual.fallback })).toHaveCount(0);
  await expect(stepTitle(page)).not.toHaveAttribute("lang", /.+/);
  // It names no lab: the last step has no lab card.
  await pills(page).nth(0).getByRole("button").focus();
  await page.keyboard.press("End");
  await expect(player(page).locator("[data-completed]")).toBeVisible();
  await expect(player(page).locator("[data-lab-card]")).toHaveCount(0);
});

test.describe("a visual lesson inside a text", () => {
  test("a docs page draws it through the public route, with a link to its own page", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const lesson = lessonIn("uz");
    await page.goto("/uz/docs/devops/bloklar-namunasi");
    const embed = page.locator('[data-block="visual"] [data-visual-embed="network-policy"]');
    await expect(embed.getByRole("heading", { name: lesson.title })).toBeVisible();
    await expect(embed.getByRole("img")).toBeVisible();
    await embed.getByRole("navigation").getByRole("button").first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(embed.locator("[data-step-panel]").getByRole("heading")).toHaveText(
      lesson.steps[1]!.title,
    );
    await expect(embed.getByRole("link", { name: uz.visual.open })).toHaveAttribute(
      "href",
      "/uz/visual/network-policy",
    );
    errors.expectNone();
  });

  test("a course lesson draws it through the lesson and reports nothing", async ({ page }) => {
    const requests: string[] = [];
    const user = await signIn(page, { to: "/learn/pod-security-standards/capabilities" });
    page.on("request", (request) => requests.push(request.url()));
    const embed = page.locator('[data-block="visual"] [data-visual-embed="network-policy"]');
    await expect(embed.getByRole("img")).toBeVisible();
    // Inside a course there is no link to a public page: the lesson may not be public.
    await expect(embed.getByRole("link", { name: uz.visual.open })).toHaveCount(0);
    await embed.getByRole("navigation").getByRole("button").first().focus();
    await page.keyboard.press("End");
    await expect(embed.locator("[data-lab-card]")).toBeVisible();
    await expect(embed.locator("[data-completed]")).toHaveCount(0);
    const answer = await page.request.get(`${API_URL}/e2e/visual?user=${encodeURIComponent(user)}`);
    expect(((await answer.json()) as { completions: number }).completions).toBe(0);
    // The lesson's own "I finished the lesson" button is still there.
    await expect(page.getByRole("button", { name: uz.lesson.complete })).toBeVisible();
  });
});

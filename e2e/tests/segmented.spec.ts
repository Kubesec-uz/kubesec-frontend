import { expect, test, type Locator, type Page } from "@playwright/test";
import { CLASS_TEACHER } from "../api/classroom.ts";
import { LESSON } from "../api/live.ts";
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { fakeChat, localized, signIn } from "./helpers.ts";

/**
 * The segmented control (packages/ui segmented-control.tsx, and `Tabs variant="pill"`) measured
 * in the browser at 1440 and 390 px: every label on one line inside its padding, 4px between
 * items, the chosen pill painted under its label, the track on screen (scrolling sideways when
 * its items do not fit, never squeezing them), a focus ring that nothing cuts off, and the 44px
 * hit area. First the /dev/states demo with short and long labels, then every route that uses it.
 */

const widths = [1440, 390] as const;

/**
 * Problems of every visible segmented control under `scope`, as readable lines; none = fine.
 * `wholePage`: also the page's own width (on real routes; the demo page has other demos too).
 */
function measure(scope: Locator, wholePage: boolean) {
  return scope.evaluate((root, wholePage) => {
    const problems: string[] = [];
    const px = (value: string) => parseFloat(value) || 0;
    const viewport = document.documentElement.clientWidth;
    const tracks = [...root.querySelectorAll<HTMLElement>('[data-slot="segmented"]')].filter(
      (el) => el.getClientRects().length > 0,
    );
    for (const track of tracks) {
      const name = track.getAttribute("aria-label") ?? "segmented";
      const style = getComputedStyle(track);
      const box = track.getBoundingClientRect();
      if (box.left < -0.5 || box.right > viewport + 0.5)
        problems.push(`${name}: track ${box.left}–${box.right} is outside 0–${viewport}`);
      const scrolls = /auto|scroll/.test(style.overflowX);
      const overflows = track.scrollWidth > track.clientWidth + 1;
      if (overflows && !scrolls)
        problems.push(`${name}: the items overflow a track that does not scroll`);
      if (overflows && !track.dataset.overflow)
        problems.push(`${name}: it scrolls, but no edge fades (data-overflow)`);
      const shown = {
        left: box.left + px(style.borderLeftWidth),
        right: box.left + px(style.borderLeftWidth) + track.clientWidth,
      };
      const wraps = style.flexWrap === "wrap";
      const items = [...track.querySelectorAll<HTMLElement>('[data-slot="segmented-item"]')];
      if (items.length < 2) problems.push(`${name}: ${items.length} item(s)`);
      if (!items.some((item) => /^(on|active)$/.test(item.dataset.state ?? "")))
        problems.push(`${name}: no chosen item`);
      let previous: DOMRect | null = null;
      for (const item of items) {
        const label = `${name} › ${item.textContent?.trim()}`;
        const own = getComputedStyle(item);
        const rect = item.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(item);
        const text = range.getBoundingClientRect();
        // One line: a wrapped label is about twice as tall as its font size.
        if (text.height > px(own.fontSize) * 1.8)
          problems.push(`${label}: the label wraps (${text.height}px high)`);
        const left = rect.left + px(own.paddingLeft) + px(own.borderLeftWidth);
        const right = rect.right - px(own.paddingRight) - px(own.borderRightWidth);
        if (px(own.paddingLeft) < 7 || px(own.paddingRight) < 7)
          problems.push(`${label}: padding ${own.paddingLeft} / ${own.paddingRight}`);
        if (text.left < left - 1 || text.right > right + 1)
          problems.push(
            `${label}: the label (${text.left}–${text.right}) does not fit its pill (${left}–${right})`,
          );
        if (item.scrollWidth > item.clientWidth + 1) problems.push(`${label}: content overflows`);
        if (/^(on|active)$/.test(item.dataset.state ?? "")) {
          const painted =
            own.backgroundImage !== "none" ||
            !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(own.backgroundColor);
          if (!painted) problems.push(`${label}: the chosen pill has no background`);
          if (rect.left < shown.left - 0.5 || rect.right > shown.right + 0.5)
            problems.push(`${label}: the chosen item is scrolled out of view`);
        }
        if (previous) {
          const sameRow = Math.abs(rect.top - previous.top) < 1;
          if (!sameRow && !wraps) problems.push(`${label}: moved to another row`);
          const gap = rect.left - previous.right;
          if (sameRow && gap < 3.5) problems.push(`${label}: ${gap}px from the previous item`);
        }
        previous = rect;
      }
    }
    const page = document.documentElement.scrollWidth;
    if (wholePage && page > viewport)
      problems.push(`the page is ${page}px wide in a ${viewport}px window`);
    return { tracks: tracks.length, problems };
  }, wholePage);
}

/**
 * Focuses every item from the keyboard (roving tab stops are focused directly) and checks the
 * focus ring and the hit area: the ring is drawn and inside what the track shows, and points just
 * above and below the item's middle (44px apart) still reach the item.
 */
async function focusAndHit(page: Page, scope: Locator) {
  // Keyboard modality, so focus() shows :focus-visible as it does for a keyboard user.
  await page.keyboard.press("Shift");
  const items = scope.locator('[data-slot="segmented"] [data-slot="segmented-item"]');
  const problems: string[] = [];
  for (const item of await items.all()) {
    if (!(await item.isVisible())) continue;
    await item.focus();
    problems.push(
      ...(await item.evaluate((el) => {
        const found: string[] = [];
        const label = el.textContent?.trim();
        const own = getComputedStyle(el);
        if (!el.matches(":focus-visible")) return [`${label}: not :focus-visible after focus()`];
        if (own.outlineStyle === "none" || parseFloat(own.outlineWidth) < 2)
          found.push(`${label}: no focus ring (${own.outlineStyle} ${own.outlineWidth})`);
        // Into the middle of the window (the page only, not the track), so both probes land on it.
        const before = el.getBoundingClientRect();
        window.scrollBy(0, before.top + before.height / 2 - window.innerHeight / 2);
        const rect = el.getBoundingClientRect();
        const reach = parseFloat(own.outlineOffset) + parseFloat(own.outlineWidth);
        const track = el.closest<HTMLElement>('[data-slot="segmented"]');
        if (track && getComputedStyle(track).overflowX !== "visible") {
          const t = getComputedStyle(track);
          const box = track.getBoundingClientRect();
          const clip = {
            left: box.left + parseFloat(t.borderLeftWidth),
            right: box.right - parseFloat(t.borderRightWidth),
            top: box.top + parseFloat(t.borderTopWidth),
            bottom: box.bottom - parseFloat(t.borderBottomWidth),
          };
          if (
            rect.left - reach < clip.left - 0.5 ||
            rect.right + reach > clip.right + 0.5 ||
            rect.top - reach < clip.top - 0.5 ||
            rect.bottom + reach > clip.bottom + 0.5
          )
            found.push(`${label}: the track cuts off the focus ring`);
        }
        const x = rect.left + rect.width / 2;
        for (const y of [rect.top + rect.height / 2 - 21, rect.top + rect.height / 2 + 21]) {
          const hit = document.elementFromPoint(x, y);
          if (!hit || !el.contains(hit))
            found.push(`${label}: (${Math.round(x)}, ${Math.round(y)}) hits ${hit?.tagName}`);
        }
        return found;
      })),
    );
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  return problems;
}

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".skeleton-group")).toHaveCount(0);
}

/**
 * `measure` again until it finds nothing; after 15 s the last problems fail the test. A track
 * that scrolls gets `data-overflow` from a layout effect, which runs only once React has hydrated
 * the page: on a busy machine that can be seconds after the fonts and the streamed parts are in
 * (measured: 6 to 7 s with the CPU throttled 30 times; one failure in a full local run).
 */
async function expectNoProblems(scope: Locator, wholePage: boolean, message: string) {
  await expect
    .poll(async () => (await measure(scope, wholePage)).problems, { message, timeout: 15_000 })
    .toEqual([]);
}

for (const width of widths) {
  test.describe(`@${width}`, () => {
    test.use({ viewport: { width, height: 900 }, baseURL: WEB_URL });

    test("demo: short and long labels", async ({ page }, testInfo) => {
      await page.goto("/uz/dev/states#segmented");
      await settle(page);
      for (const size of ["short", "long"]) {
        const group = page.getByTestId(`segmented-${size}`);
        const { tracks } = await measure(group, false);
        expect(tracks, `${size}: controls`).toBe(4);
        await expectNoProblems(group, false, `${size} labels`);
        // At rest, before the focus checks scroll the rows.
        await testInfo.attach(`segmented-${size}-${width}.png`, {
          body: await group.screenshot({ animations: "disabled" }),
          contentType: "image/png",
        });
        expect(await focusAndHit(page, group), `${size} labels: focus and hit area`).toEqual([]);
      }
      // At 390 the long labels do not fit: the row scrolls, and its last item can be reached.
      const long = page.getByTestId("segmented-long").getByRole("navigation").first();
      const overflow = await long.evaluate((el) => el.scrollWidth - el.clientWidth);
      if (width === 390) expect(overflow, "long labels scroll at 390").toBeGreaterThan(0);
      else expect(overflow, "long labels fit at 1440").toBeLessThanOrEqual(0);
      const last = long.getByRole("link").last();
      await last.scrollIntoViewIfNeeded();
      const shown = await last.evaluate((el) => {
        const track = el.parentElement!.getBoundingClientRect();
        const item = el.getBoundingClientRect();
        return item.left >= track.left - 0.5 && item.right <= track.right + 0.5;
      });
      expect(shown, "the last long label scrolls fully into view").toBe(true);
    });
  });

  // Every route with a segmented control; `min`: how many show at this width.
  const routes: { path: string; min: number; app?: "admin" }[] = [
    { path: "/classes", min: 1 },
    { path: "/classes?tab=archive", min: 1 },
    { path: `/classes/${CLASS_TEACHER}`, min: 1 },
    { path: "/live", min: 1 },
    { path: "/live?tab=recordings", min: 1 },
    { path: `/live/${LESSON.onAir}`, min: 1 },
    { path: "/ctf", min: 1 },
    { path: "/play", min: 2 },
    { path: "/play/free", min: 2 },
    { path: "/articles", min: 1 },
    { path: "/learn/pod-security-standards/privileged-baseline-restricted", min: 1 },
    { path: "/ui", min: 7 },
    { path: "/live", min: 1, app: "admin" },
  ];
  for (const route of routes) {
    const app = route.app ?? "web";
    test(`${app} ${route.path} @${width}`, async ({ browser }, testInfo) => {
      const page = await browser.newPage({
        baseURL: app === "admin" ? ADMIN_URL : WEB_URL,
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      await fakeChat(page);
      await signIn(page, { app, to: app === "admin" ? "/" : "/learn" });
      await page.goto(app === "web" ? localized(route.path) : route.path);
      await settle(page);
      const body = page.locator("body");
      const { tracks } = await measure(body, true);
      expect(tracks, "segmented controls on the page").toBeGreaterThanOrEqual(route.min);
      await expectNoProblems(body, true, "segmented controls");
      const first = page.locator('[data-slot="segmented"]').filter({ visible: true }).first();
      await testInfo.attach(`${app}${route.path.replaceAll("/", "_")}-${width}.png`, {
        body: await first.screenshot({ animations: "disabled" }),
        contentType: "image/png",
      });
      expect(await focusAndHit(page, body), "focus and hit area").toEqual([]);
      await page.close();
    });
  }
}

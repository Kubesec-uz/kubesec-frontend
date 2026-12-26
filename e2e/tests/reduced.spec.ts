import { writeFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { fakeChat, localized, moving, signIn, watchErrors } from "./helpers.ts";

/**
 * Every route, twice.
 *
 * Reduced motion: the page is in its final state from the start. Once it has loaded nothing
 * moves and nothing waits to come in; after scrolling to the end and back it looks exactly as it
 * did, pixel for pixel. Parts that change by themselves are masked: clocks, the terminal and the
 * video.
 *
 * Motion on: nothing moves for longer than 5 s (WCAG 2.2.2: moving content that starts by itself
 * needs a way to stop it if it runs longer), and in the end the page stands still. Excepted: the
 * spinners and the skeleton band, which run only while something loads (the criterion's
 * "essential" exception), and the lab terminal's cursor, its text caret.
 */

type Route = { path: string; status?: number; session?: boolean; role?: string };
type AppRoute = Route & { app: "web" | "admin"; base: string };
const all: AppRoute[] = [
  ...routes.web.map((r: Route) => ({ ...r, app: "web" as const, base: WEB_URL })),
  ...routes.admin.map((r: Route) => ({ ...r, app: "admin" as const, base: ADMIN_URL })),
];

/**
 * Changing by themselves: clocks, the terminal (its box, which is there before xterm), videos,
 * and an image of a text, which loads when the reader gets near it (its box keeps its size).
 */
const LIVE = ['[role="timer"]', "[data-terminal]", "video", "iframe", '[data-block="image"] img'];
/** Moving while something loads, or the terminal's caret: not counted with motion on. */
const EXEMPT = /^ks-(spin|shimmer)\b|xterm/;

/** Opens the route (signed in when it needs it), hydrated, streamed and drawn. */
async function open(browser: Browser, route: AppRoute, reducedMotion: "reduce" | "no-preference") {
  const page = await browser.newPage({
    baseURL: route.base,
    viewport: { width: 1440, height: 900 },
    reducedMotion,
  });
  await fakeChat(page);
  if (route.session) {
    await signIn(page, {
      app: route.app,
      to: route.app === "admin" ? "/" : "/learn",
      role: route.role,
    });
  }
  const watch = watchErrors(page);
  const response = await page.goto(route.app === "web" ? localized(route.path) : route.path);
  expect(response?.status()).toBe(route.status ?? 200);
  // Hydrated (React's keys on the page's elements), fonts loaded, two frames drawn.
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.body.querySelectorAll("*")].some((el) =>
          Object.keys(el).some((key) => key.startsWith("__react")),
        ),
      ),
    )
    .toBe(true);
  // Streamed parts have arrived (their skeletons are gone), and a live lesson's chat has had its
  // first answer (history, pinned message, questions, viewers) or given up.
  await expect(page.locator(".skeleton-group")).toHaveCount(0);
  await expect(page.locator('[data-chat="connecting"]')).toHaveCount(0);
  // The same for what else the page reads once it runs: a CTF event's stream writes its line
  // ("the page updates itself") when it opens, and a list that is being read says so
  // (`aria-busy`). A screenshot before that differs from one after it, whatever moves.
  await expect(page.locator('[data-live="connecting"]')).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  return { page, watch };
}

/** To the end and back, as a reader would, so that what waits below the window comes in. */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => done(null)));
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y);
      await frame();
      await frame();
    }
    scrollTo(0, 0);
    await frame();
  });
}

/** Animations that run (or ran) longer than 5 s, by name and length. */
function overFiveSeconds(page: Page) {
  return page.evaluate((exempt) => {
    const skip = new RegExp(exempt);
    return document.getAnimations().flatMap((animation) => {
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target;
      const name =
        animation instanceof CSSAnimation
          ? animation.animationName
          : animation instanceof CSSTransition
            ? `transition ${animation.transitionProperty}`
            : animation.id || "animation";
      const where = target instanceof Element && target.closest(".xterm") ? "xterm" : "";
      if (skip.test(`${name} ${where}`)) return [];
      const length = Number(effect?.getComputedTiming().activeDuration ?? 0);
      return length > 5000 ? [`${name} (${length} ms) on ${target?.nodeName.toLowerCase()}`] : [];
    });
  }, EXEMPT.source);
}

for (const route of all) {
  test(`reduced: ${route.app} ${route.path}`, async ({ browser }, testInfo) => {
    const { page, watch } = await open(browser, route, "reduce");
    expect(await moving(page), "moving once loaded").toEqual([]);
    const mask = LIVE.map((selector) => page.locator(selector));
    const first = await page.screenshot({ fullPage: true, mask });

    // Nothing was waiting below the window.
    await scrollThrough(page);
    expect(await moving(page), "moving after scrolling").toEqual([]);
    await expect(page.locator("[data-reveal]")).toHaveCount(0);
    const again = await page.screenshot({ fullPage: true, mask });
    if (!again.equals(first) && (await changedPixels(browser, first, again)) > 0) {
      for (const [name, body] of [
        ["first", first],
        ["again", again],
      ] as const) {
        const path = testInfo.outputPath(`${name}.png`);
        await writeFile(path, body);
        await testInfo.attach(name, { path, contentType: "image/png" });
      }
    }
    expect(await changedPixels(browser, first, again), "pixels changed by scrolling").toBe(0);
    watch.expectNone();
    await page.close();
  });

  test(`motion: ${route.app} ${route.path} stops within 5 s`, async ({ browser }) => {
    const { page, watch } = await open(browser, route, "no-preference");
    expect(await overFiveSeconds(page), "longer than 5 s once loaded").toEqual([]);
    await scrollThrough(page);
    expect(await overFiveSeconds(page), "longer than 5 s after scrolling").toEqual([]);
    // In the end everything stands still.
    await expect
      .poll(async () => (await moving(page)).filter((name) => !EXEMPT.test(name)), {
        message: "still moving",
        timeout: 20_000,
      })
      .toEqual([]);
    watch.expectNone();
    await page.close();
  });
}

/**
 * Pixels whose colour differs by more than 16 levels in a channel (any motion that was left
 * over: something faded or moved). Smaller differences are the browser drawing an edge again
 * after scrolling (anti-aliasing of rounded corners), not motion.
 */
async function changedPixels(browser: Browser, a: Buffer, b: Buffer) {
  if (a.equals(b)) return 0;
  const page = await browser.newPage();
  const count = await page.evaluate(
    async ([a, b]) => {
      const pixels = async (base64: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, canvas.width, canvas.height);
      };
      const [x, y] = await Promise.all([pixels(a), pixels(b)]);
      if (x.width !== y.width || x.height !== y.height) return x.width * x.height;
      let changed = 0;
      for (let i = 0; i < x.data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
          if (Math.abs(x.data[i + c]! - y.data[i + c]!) > 16) {
            changed++;
            break;
          }
        }
      }
      return changed;
    },
    [a.toString("base64"), b.toString("base64")] as const,
  );
  await page.close();
  return count;
}

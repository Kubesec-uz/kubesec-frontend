import { writeFile } from "node:fs/promises";
import { expect, test, type Browser } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { moving, signIn, watchErrors } from "./helpers.ts";

/**
 * With reduced motion every page is in its final state from the start: once it has loaded
 * nothing moves and nothing waits to come in, and after scrolling to the end and back it looks
 * exactly as it did, pixel for pixel. Parts that change by themselves are masked: clocks, the
 * terminal and the video.
 */

type Route = { path: string; status?: number; session?: boolean };
const all = [
  ...routes.web.map((r: Route) => ({ ...r, app: "web", base: WEB_URL })),
  ...routes.admin.map((r: Route) => ({ ...r, app: "admin", base: ADMIN_URL })),
];

const LIVE = ['[role="timer"]', ".xterm", "video"];

for (const route of all) {
  test(`${route.app} ${route.path}`, async ({ browser }, testInfo) => {
    const page = await browser.newPage({
      baseURL: route.base,
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    if (route.session)
      await signIn(page, { app: route.app, to: route.app === "admin" ? "/" : "/learn" });
    const watch = watchErrors(page);
    const response = await page.goto(route.path);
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
    // Streamed parts have arrived (their skeletons are gone).
    await expect(page.locator(".skeleton-group")).toHaveCount(0);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    expect(await moving(page), "moving once loaded").toEqual([]);
    const mask = LIVE.map((selector) => page.locator(selector));
    const first = await page.screenshot({ fullPage: true, mask });

    // To the end and back, as a reader would: nothing was waiting below the window.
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

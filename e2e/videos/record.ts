import { test as base, type Locator, type Page } from "@playwright/test";
import { middleOf } from "../tests/helpers.ts";

/**
 * Helpers for the review videos (playwright.videos.config.ts): a person's pace instead of a
 * test's, and a visible pointer, because a recording has no cursor.
 */

/** Pages of these tests draw the pointer. */
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.addInitScript(drawPointer);
    await run(page);
  },
});

/**
 * A ring that follows the mouse and shrinks while a button is held. In the page, but only in
 * the recordings; it takes no pointer events and is added at the first mouse move, after React
 * has hydrated the page.
 */
function drawPointer() {
  const ring = document.createElement("div");
  ring.setAttribute("aria-hidden", "true");
  ring.style.cssText = [
    "position:fixed",
    "left:-11px",
    "top:-11px",
    "width:22px",
    "height:22px",
    "border-radius:50%",
    "border:2px solid rgb(255 255 255 / 0.9)",
    "background:rgb(96 165 250 / 0.35)",
    "box-shadow:0 0 0 1px rgb(0 0 0 / 0.5)",
    "pointer-events:none",
    "z-index:2147483647",
    "transition:scale 90ms",
  ].join(";");
  const place = (event: MouseEvent) => {
    ring.style.translate = `${event.clientX}px ${event.clientY}px`;
    if (!ring.isConnected) document.body.append(ring);
  };
  addEventListener("mousemove", place, { capture: true, passive: true });
  addEventListener("mousedown", (event) => {
    place(event);
    ring.style.scale = "0.7";
  });
  addEventListener("mouseup", () => {
    ring.style.scale = "1";
  });
}

/** Saves the page's video as docs/motion/<name>.webm (closing the page ends the recording). */
export async function keep(page: Page, name: string) {
  const video = page.video();
  if (!video) throw new Error("No video: record with playwright.videos.config.ts");
  await page.close();
  await video.saveAs(new URL(`../../docs/motion/${name}.webm`, import.meta.url).pathname);
}

/** Lets the viewer look. */
export const pause = (page: Page, ms: number) => page.waitForTimeout(ms);

const pointers = new WeakMap<Page, { x: number; y: number }>();

/** Moves the mouse to (x, y) the way a hand does: in steps, not in one jump. */
export async function glide(page: Page, x: number, y: number) {
  const from = pointers.get(page) ?? { x: 720, y: 450 };
  const steps = Math.max(8, Math.round(Math.hypot(x - from.x, y - from.y) / 30));
  await page.mouse.move(x, y, { steps });
  pointers.set(page, { x, y });
}

/** Glides to the middle of the element and clicks it, with a moment on the way in. */
export async function press(page: Page, target: Locator) {
  const { x, y } = await middleOf(target);
  await glide(page, x, y);
  await pause(page, 250);
  await page.mouse.down();
  await pause(page, 90);
  await page.mouse.up();
}

/** Glides to the element and rests on it. */
export async function hover(page: Page, target: Locator, ms = 900) {
  const { x, y } = await middleOf(target);
  await glide(page, x, y);
  await pause(page, ms);
}

/** Clicks into the field and types at a person's pace. */
export async function typeInto(page: Page, field: Locator, text: string) {
  await press(page, field);
  await page.keyboard.type(text, { delay: 45 });
}

/** Presses the drag handle, moves it `dy` pixels slowly, holds a moment and lets go. */
export async function dragBy(page: Page, handle: Locator, dy: number) {
  const { x, y } = await middleOf(handle);
  await glide(page, x, y);
  await pause(page, 300);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 40 });
  pointers.set(page, { x, y: y + dy });
  await pause(page, 500);
  await page.mouse.up();
}

/** Scrolls with the wheel, a notch at a time, until the end of the page or `max` pixels. */
export async function scrollDown(page: Page, { max = Infinity, notch = 100, every = 70 } = {}) {
  for (let done = 0; done < max; done += notch) {
    const atEnd = await page.evaluate(
      () => scrollY + innerHeight >= document.documentElement.scrollHeight - 1,
    );
    if (atEnd) return;
    await page.mouse.wheel(0, notch);
    await pause(page, every);
  }
}

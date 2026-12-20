import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page } from "@playwright/test";
import { LESSON } from "../api/live.ts";
import { API_URL } from "./env.ts";

/**
 * Clicks the middle of the element with the real mouse (not `locator.click()`), so an overlay
 * that covers the control (e.g. a stray `touch-target` hit area) makes the test fail.
 */
export async function click(page: Page, target: Locator) {
  const { x, y } = await middleOf(target);
  await page.mouse.click(x, y);
}

/**
 * Presses the element with the real mouse, moves it `dy` pixels down (up when negative) in
 * small steps, and lets go; `beforeRelease` runs while it is still held.
 */
export async function drag(
  page: Page,
  target: Locator,
  dy: number,
  beforeRelease?: () => Promise<void>,
) {
  const { x, y } = await middleOf(target);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 12 });
  await beforeRelease?.();
  await page.mouse.up();
}

/** The middle of the element, scrolled into view, once React has hydrated it. */
export async function middleOf(target: Locator) {
  await target.scrollIntoViewIfNeeded();
  // Server-rendered controls do nothing until React hydrates them: wait for React's fiber key
  // on the element (not on elements React does not own, e.g. inside xterm).
  await expect
    .poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__react"))), {
      message: "target is hydrated",
    })
    .toBe(true);
  const box = await target.boundingBox();
  if (!box) throw new Error("target is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Collects uncaught errors and console errors (except 404s of probing requests). */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  return {
    errors,
    expectNone: () => expect(errors, "page errors").toEqual([]),
  };
}

type SignIn = { app?: string; to?: string; role?: string; lands?: string };

/**
 * Names the person the fixture's identity server signs in (it has no login page). A cookie of that
 * server, because the browser reaches it through redirects, which `page.route` does not see.
 */
export async function signInAs(page: Page, user: string) {
  await page
    .context()
    .addCookies([{ name: "e2e_user", value: encodeURIComponent(user), url: API_URL }]);
}

/**
 * Signs a new learner (or admin) in through the fixture's identity server. The fixture API keeps
 * its state per user, so every test has its own. `role` is the name before the dot: the fixture
 * gives the admin role to names that start with "admin", the teacher role to names that start with
 * "teacher", the moderator role to names that start with "moderator", and an unconfirmed e-mail to
 * names that start with "yangi". `lands`: the address that opens afterwards, when it is not `to`.
 */
export async function signIn(page: Page, { app = "web", to = "/learn", ...more }: SignIn = {}) {
  const { role = app === "admin" ? "admin" : "aziza", lands = to } = more;
  const user = `${role}.${randomUUID().slice(0, 8)}@example.test`;
  await signInAs(page, user);
  const sign = app === "admin" ? "/signin" : "/login";
  await page.goto(`${sign}?callbackUrl=${encodeURIComponent(to)}`);
  // The web app goes to the identity server at once; the admin app shows its own button first.
  if (app === "admin") await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await page.waitForURL((url) => url.pathname + url.search === lands);
  return user;
}

/** The names of the CSS animations playing now ("ks-shake", "ks-wipe::after"…). */
export function runningAnimations(page: Page) {
  return page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      if (!(animation instanceof CSSAnimation) || animation.playState !== "running") return [];
      const pseudo = (animation.effect as KeyframeEffect | null)?.pseudoElement ?? "";
      return [`${animation.animationName}${pseudo}`];
    }),
  );
}

/**
 * What moves on the page: every running CSS and Web animation, and transitions of transform or
 * opacity. Left out: finished animations (one with `both` stays listed, holding its end state)
 * and colour transitions (a hover, a tab's border handing over to its sliding indicator), which
 * move nothing. Each entry names the animation and its element, so a failure reads well.
 */
export function moving(page: Page) {
  return page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      if (animation.playState !== "running") return [];
      const colourOnly =
        animation instanceof CSSTransition &&
        !/^(transform|translate|scale|rotate|opacity)$/.test(animation.transitionProperty);
      if (colourOnly) return [];
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target;
      const name =
        animation instanceof CSSAnimation
          ? animation.animationName
          : animation instanceof CSSTransition
            ? `transition ${animation.transitionProperty}`
            : animation.id || "animation";
      const where = target ? `${target.tagName.toLowerCase()}.${target.classList[0] ?? ""}` : "?";
      return [`${name} on ${where}${effect?.pseudoElement ?? ""}`];
    }),
  );
}

type RoundTrip = {
  /** How it is closed; Esc by default. */
  close?: () => Promise<void>;
  /** Where the focus must be afterwards; the opener by default. */
  back?: Locator;
};

/**
 * Opens an overlay with the real mouse, checks that the focus moved into it, closes it and
 * checks that it is gone and the focus is back where it came from.
 */
export async function roundTrip(
  page: Page,
  opener: Locator,
  overlay: Locator,
  { close = () => page.keyboard.press("Escape"), back = opener }: RoundTrip = {},
) {
  await click(page, opener);
  await expect(overlay).toBeVisible();
  await expect
    .poll(() => overlay.evaluate((el) => el.contains(document.activeElement)), {
      message: "the focus is inside the overlay",
    })
    .toBe(true);
  await close();
  await expect(overlay).toHaveCount(0);
  await expect(back).toBeFocused();
}

// ---- The chat socket of the live lessons -----------------------------------------------------

/** What the chat's welcome says about each lesson of the fixture API. */
const STATES: Record<string, string> = {
  onAir: "live",
  ended: "ended",
  recording: "recording_ready",
};

export const person = {
  id: "00000000-0000-7000-8000-00000000a101",
  name: "Aziza Namuna",
  role: "viewer",
};
export const teacherPerson = {
  id: "00000000-0000-7000-8000-00000000a100",
  name: "Sardor Karimov",
  role: "teacher",
};
export const chatMessage = (id: string, text: string, author = teacherPerson) => ({
  id: `00000000-0000-7000-8000-0000000c${id}`,
  text,
  author,
  sentAt: new Date().toISOString(),
});

/** The chat socket of the lessons: the server's side played by the test (no server involved). */
export async function fakeChat(
  page: Page,
  {
    canPost = true,
    state,
    closeFirst = false,
  }: { canPost?: boolean; state?: string; closeFirst?: boolean } = {},
) {
  let connections = 0;
  const received: unknown[] = [];
  const server = { state };
  const stateOf = (url: string) =>
    server.state ??
    STATES[Object.entries(LESSON).find(([, id]) => url.includes(id))?.[0] ?? ""] ??
    "scheduled";
  await page.routeWebSocket(/\/chat\/ws/, (ws) => {
    connections += 1;
    const first = connections === 1;
    ws.send(
      JSON.stringify({
        type: "welcome",
        canModerate: false,
        canPost,
        history: [chatMessage("0001", "Endi Wireshark'da trafikni ko'ramiz.")],
        pinned: chatMessage("0002", "Savollaringizni «Savollar» bo'limiga yozing."),
        questions: [
          {
            id: "00000000-0000-7000-8000-0000000d0001",
            text: "MITM hujumida HTTPS to'liq himoya qiladimi?",
            status: "approved",
            votes: 3,
            voted: false,
            askedAt: new Date().toISOString(),
            author: { ...person, name: "Bobur Aliyev" },
          },
        ],
        state: stateOf(ws.url()),
        viewers: 42,
        you: canPost ? person : null,
      }),
    );
    ws.onMessage((raw) => {
      const message = JSON.parse(String(raw)) as { type: string; clientId?: string; text?: string };
      received.push(message);
      if (message.type === "send") {
        ws.send(
          JSON.stringify({
            type: "ack",
            clientId: message.clientId,
            id: `00000000-0000-7000-8000-0000000c1${received.length}`,
          }),
        );
        ws.send(
          JSON.stringify({
            type: "message",
            message: chatMessage(`1${received.length}`, message.text ?? "", person),
          }),
        );
      }
      if (message.type === "ask") {
        ws.send(
          JSON.stringify({
            type: "question",
            question: {
              id: "00000000-0000-7000-8000-0000000d0002",
              text: message.text,
              status: "pending",
              votes: 0,
              voted: false,
              askedAt: new Date().toISOString(),
              author: person,
            },
          }),
        );
      }
    });
    if (closeFirst && first) setTimeout(() => ws.close({ code: 1001 }), 400);
  });
  return { connections: () => connections, received, server };
}

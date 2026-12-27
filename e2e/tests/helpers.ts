import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isLocale, type Locale } from "@kubesec/i18n";
import { expect, type Locator, type Page, type WebSocketRoute } from "@playwright/test";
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

/**
 * A web path in one language: "/courses" → "/uz/courses", "/" → "/uz". A path that already has a
 * language stays as it is. Every web page lives under /uz, /ru or /en (frontend D-19.10).
 */
export function localized(path: string, locale: Locale = "uz"): string {
  if (isLocale(path.split(/[/?#]/)[1])) return path;
  return path === "/"
    ? `/${locale}`
    : /^\/[?#]/.test(path)
      ? `/${locale}${path.slice(1)}`
      : `/${locale}${path}`;
}

type SignIn = { app?: string; to?: string; role?: string; lands?: string; locale?: Locale };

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
 * names that start with "yangi"; core-api's fixture refuses names that start with "uninvited", as
 * during the closed beta, and says that the beta is off to "admin-open". `lands`: the address that opens afterwards, when it is not `to`.
 * Web paths get the `locale` prefix (uz by default) unless they have one.
 */
export async function signIn(page: Page, { app = "web", locale = "uz", ...more }: SignIn = {}) {
  const web = (path: string) => (app === "admin" ? path : localized(path, locale));
  const to = web(more.to ?? "/learn");
  const lands = more.lands === undefined ? to : web(more.lands);
  const role = more.role ?? (app === "admin" ? "admin" : "aziza");
  const user = `${role}.${randomUUID().slice(0, 8)}@example.test`;
  await signInAs(page, user);
  const sign = app === "admin" ? "/signin" : localized("/login", locale);
  await page.goto(`${sign}?callbackUrl=${encodeURIComponent(to)}`);
  // The web app goes to the identity server at once; the admin app shows its own button first.
  if (app === "admin") await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await page.waitForURL((url) => url.pathname + url.search === lands);
  return user;
}

/** Sets a user's profile language in the fixture API, as a change on another device would. */
export async function setProfileLocale(page: Page, user: string, locale: Locale) {
  const answer = await page.request.post(
    `${API_URL}/e2e/settings?user=${encodeURIComponent(user)}`,
    { data: { locale } },
  );
  expect(answer.ok()).toBe(true);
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
  hidden: "ended",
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

/**
 * The lab gateway's terminal socket, played by the test (D-124): `ready`, a prompt as binary
 * frames, input echoed back, `pong` for `ping`. `received` keeps what the page sent (text frames
 * parsed, binary frames as text); `close` closes the newest connection with a gateway close code.
 */
export async function fakeTerminal(page: Page, { prompt = "student@lab:~$ " } = {}) {
  const sockets: WebSocketRoute[] = [];
  const received: ({ type: string; cols?: number; rows?: number } | string)[] = [];
  await page.routeWebSocket(/\/terminal\/v1\/sessions\//, (ws) => {
    sockets.push(ws);
    if (sockets.slice(0, -1).some((other) => other.url() === ws.url())) {
      // The gateway's tickets work once (4401 on reuse); a page that opens a ticket's address
      // twice has kept an old one.
      ws.close({ code: 4401 });
      return;
    }
    ws.send(JSON.stringify({ type: "ready", idleTimeoutSeconds: 900, readOnly: false }));
    ws.send(Buffer.from(prompt));
    ws.onMessage((message) => {
      if (typeof message === "string") {
        const control = JSON.parse(message) as { type: string };
        received.push(control);
        if (control.type === "ping") ws.send(JSON.stringify({ type: "pong" }));
        return;
      }
      received.push(message.toString("utf8"));
      // The shell echoes; Enter starts a new line and a prompt.
      ws.send(Buffer.from(message.toString("utf8").replace(/\r/g, `\r\n${prompt}`)));
    });
  });
  return {
    connections: () => sockets.length,
    /** Each connection's address; every ticket in them is new. */
    urls: () => sockets.map((ws) => ws.url()),
    received,
    input: () => received.filter((item) => typeof item === "string").join(""),
    send: (message: object) => sockets.at(-1)?.send(JSON.stringify(message)),
    close: (code: number) => sockets.at(-1)?.close({ code }),
  };
}

/** Moves the user's live lab session as the lab services would (fixture API, `/e2e/labs`). */
export async function labControl(page: Page, user: string, body: Record<string, unknown>) {
  const answer = await page.request.post(`${API_URL}/e2e/labs?user=${encodeURIComponent(user)}`, {
    data: body,
  });
  expect(answer.ok()).toBe(true);
}

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

/** Loads axe the way the devtools run code: the page's policy refuses an added script (D-19.90). */
export const loadAxe = (page: Page) => page.evaluate(`${axe};undefined`);

/** Changes a video in YouTube Studio's place, or takes YouTube away (fixture API, `/e2e/live`). */
export async function liveControl(page: Page, user: string, body: Record<string, unknown>) {
  const answer = await page.request.post(`${API_URL}/e2e/live?user=${encodeURIComponent(user)}`, {
    data: body,
  });
  expect(answer.ok()).toBe(true);
}

/** The a11y project's checks on the page as it is: no sideways overflow, no axe violations. */
export async function expectAccessible(page: Page, width: number) {
  // After a server action revalidates the page, React puts the new <title> in place of the old
  // one; between the two the document has none for a moment, which is not what axe is asked about.
  await expect(page).toHaveTitle(/\S/);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, "horizontal overflow").toBeLessThanOrEqual(width);
  await loadAxe(page);
  const violations = await page.evaluate(async () => {
    // @ts-expect-error axe is injected above
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return (
      result.violations as { id: string; impact: string; nodes: { target: string[] }[] }[]
    ).map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
  expect(violations).toEqual([]);
}

/** Animations that run (or ran) longer than 5 s; spinners, the skeleton and xterm's caret aside. */
export function longerThanFiveSeconds(page: Page) {
  return page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target;
      const name =
        animation instanceof CSSAnimation
          ? animation.animationName
          : animation instanceof CSSTransition
            ? `transition ${animation.transitionProperty}`
            : animation.id || "animation";
      const inXterm = target instanceof Element && target.closest(".xterm");
      if (/^ks-(spin|shimmer)\b/.test(name) || inXterm) return [];
      const length = Number(effect?.getComputedTiming().activeDuration ?? 0);
      return length > 5000 ? [`${name} (${length} ms) on ${target?.nodeName.toLowerCase()}`] : [];
    }),
  );
}

/** The sum of the page's layout shifts so far (Layout Instability API), input-driven ones aside. */
export const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let sum = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
          })[]) {
            if (!entry.hadRecentInput) sum += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
        // Buffered entries arrive in the next task; then a moment for late ones.
        setTimeout(() => resolve(sum), 1500);
      }),
  );

/** A few sentences of the site itself in one language: real text to measure a column with. */
export const sentenceOf = (t: {
  reading: { fallback: string };
  docs: { homeLead: string; search: { none: string } };
  lesson: { resume: string };
}) => [t.reading.fallback, t.docs.search.none, t.docs.homeLead, t.lesson.resume].join(" ");

/**
 * How many characters of `text` fit a line of the first paragraph of the text in `column`: the
 * paragraph's width over the mean width of a character in its font. The fixtures' texts are
 * placeholders, so the measure is taken with real sentences.
 */
export const charactersPerLine = (column: Locator, text: string) =>
  column
    .locator("[data-reading] > p")
    .first()
    .evaluate((paragraph, sample) => {
      const probe = document.createElement("span");
      probe.style.whiteSpace = "nowrap";
      probe.textContent = sample;
      paragraph.append(probe);
      const mean = probe.getBoundingClientRect().width / sample.length;
      probe.remove();
      return paragraph.getBoundingClientRect().width / mean;
    }, text);

/** The controls that the feedback button lies on although the page is scrolled to its end. */
export const covered = (page: Page, name: string) =>
  page.evaluate((label) => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const own = document.querySelector(`button[aria-label="${label}"]`)!;
    const at = own.getBoundingClientRect();
    return [...document.querySelectorAll("a[href], button, input, select, textarea, iframe")]
      .filter((el) => {
        if (el === own || el.closest("[aria-hidden=true], [inert]")) return false;
        const box = el.getBoundingClientRect();
        return (
          box.width > 1 &&
          box.height > 1 &&
          getComputedStyle(el).visibility !== "hidden" &&
          box.left < at.right &&
          box.right > at.left &&
          box.top < at.bottom &&
          box.bottom > at.top
        );
      })
      .map((el) => el.outerHTML.slice(0, 120));
  }, name);

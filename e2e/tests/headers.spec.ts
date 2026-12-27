import { locales } from "@kubesec/i18n";
import { expect, test, type APIResponse, type Page } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { API_URL, ADMIN_URL, WEB_URL } from "./env.ts";
import { fakeChat, localized, setProfileLocale, signIn } from "./helpers.ts";

/**
 * The security headers of web and admin (step 22, D-19.89 to D-19.91): on a page, a 404, a
 * redirect and an answer that is no page; and every route in uz, ru and en without one violation
 * of its Content-Security-Policy. The suite runs over http, so there must be no HSTS here;
 * packages/auth/test/security-headers.test.ts has the https side.
 */

const ANSWER_CSP = "default-src 'none'; frame-ancestors 'none'";
const SOCKETS = API_URL.replace("http:", "ws:");

/** The policy as directive → sources. */
const parse = (csp: string) =>
  Object.fromEntries(
    csp.split("; ").map((directive) => {
      const [name, ...sources] = directive.split(" ");
      return [name, sources.join(" ")];
    }),
  );

function expectFixedHeaders(headers: Record<string, string>) {
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers).not.toHaveProperty("strict-transport-security");
  expect(headers).not.toHaveProperty("x-powered-by");
}

/** Checks a page's policy and returns its nonce. */
function expectPage(answer: APIResponse, app: "web" | "admin"): string {
  const headers = answer.headers();
  expectFixedHeaders(headers);
  const { "script-src": scripts = "", ...rest } = parse(headers["content-security-policy"] ?? "");
  expect(scripts).toMatch(/^'self' 'nonce-[A-Za-z0-9+/=]{20,}' 'strict-dynamic'$/);
  expect(rest).toEqual({
    "default-src": "'self'",
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self'",
    "font-src": "'self'",
    "connect-src": app === "web" ? `'self' ${SOCKETS}` : "'self'",
    "media-src": app === "web" ? "'self' blob:" : "'self'",
    "worker-src": "'self'",
    "frame-src":
      app === "web" ? "https://www.youtube.com https://www.youtube-nocookie.com" : "'none'",
    "object-src": "'none'",
    "base-uri": "'none'",
    "form-action": `'self' ${API_URL}`,
    "frame-ancestors": "'none'",
  });
  return scripts.split("'nonce-")[1]!.split("'")[0]!;
}

const APPS = [
  {
    app: "web",
    base: WEB_URL,
    page: "/uz",
    notFound: ["/uz/bunday/sahifa", "/uz/courses/%E0%A4%A", "/api/yoq", "/yoq.png"],
    redirects: ["/", "/uz/learn"],
    answers: ["/api/auth/session", "/api/media/yoq", "/auth/start", "/robots.txt"],
  },
  {
    app: "admin",
    base: ADMIN_URL,
    page: "/signin",
    notFound: ["/bunday/sahifa", "/users/%E0%A4%A", "/api/yoq"],
    redirects: ["/", "/users"],
    answers: ["/api/auth/session", "/api/media/yoq"],
  },
] as const;

for (const { app, base, page: path, notFound, redirects, answers } of APPS) {
  test(`${app}: headers of a page, a 404, a redirect and an API route`, async ({ browser }) => {
    const page = await browser.newPage({ baseURL: base });
    const get = (address: string) => page.request.get(address, { maxRedirects: 0 });

    const first = await get(path);
    expect(first.status()).toBe(200);
    const nonce = expectPage(first, app);
    // Every script of the page carries the nonce, and the next request has another one.
    const scripts = (await first.text()).match(/<script[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(3);
    expect(scripts.filter((tag) => !tag.includes(`nonce="${nonce}"`))).toEqual([]);
    expect(expectPage(await get(path), app)).not.toBe(nonce);
    // A policy the client sends is not the one Next.js takes the nonce from.
    const sent = await page.request.get(path, {
      headers: { "content-security-policy": "script-src 'nonce-c2VudC1ieS10aGUtY2xpZW50'" },
    });
    expect(await sent.text()).not.toContain("c2VudC1ieS10aGUtY2xpZW50");

    for (const address of redirects) {
      const answer = await get(address);
      expect(answer.status(), address).toBe(307);
      expectPage(answer, app);
    }
    for (const address of answers) {
      const { headers, status } = await get(address).then((answer) => ({
        headers: answer.headers(),
        status: answer.status(),
      }));
      expect(status, address).toBeLessThan(500);
      expectFixedHeaders(headers);
      expect(headers["content-security-policy"], address).toBe(ANSWER_CSP);
    }
    const chunk = (await first.text()).match(/\/_next\/static\/[^"\\]+\.js/)?.[0];
    expectFixedHeaders((await get(chunk ?? "no chunk")).headers());

    // The panel shows its 404 to who is signed in.
    if (app === "admin") await signIn(page, { app, to: "/" });
    for (const address of notFound) {
      const answer = await get(address);
      expect(answer.status(), address).toBe(404);
      expectPage(answer, app);
    }
    await page.close();
  });
}

test("admin: the upload of a CTF file, which does not pass the proxy, has the headers", async ({
  request,
}) => {
  const answer = await request.post(`${ADMIN_URL}/api/ctf/challenges/yoq/attachments`);
  expect(answer.status()).toBe(403);
  expectFixedHeaders(answer.headers());
  expect(answer.headers()["content-security-policy"]).toBe(ANSWER_CSP);
});

/** What the policy refused on the page so far: the browser's event, and its console message. */
async function watchPolicy(page: Page) {
  const refused: string[] = [];
  await page.exposeFunction("policyRefused", (text: string) => refused.push(text));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const { effectiveDirective, blockedURI, documentURI, sourceFile, lineNumber } = event;
      void (window as unknown as { policyRefused: (text: string) => void }).policyRefused(
        `${effectiveDirective} ${blockedURI} on ${documentURI} (${sourceFile}:${lineNumber})`,
      );
    });
  });
  page.on("console", (message) => {
    if (/content.security.policy/i.test(message.text())) refused.push(message.text());
  });
  return refused;
}

type Route = { path: string; status?: number; session?: boolean; role?: string };
/** The routes by who opens them: one sign-in for each. */
const byPerson = (list: Route[]) => {
  const people = new Map<string, Route[]>();
  for (const route of list) {
    const person = route.session ? (route.role ?? "account") : "guest";
    people.set(person, [...(people.get(person) ?? []), route]);
  }
  return people;
};

for (const locale of locales) {
  for (const { app, base, list } of [
    { app: "web", base: WEB_URL, list: routes.web as Route[] },
    { app: "admin", base: ADMIN_URL, list: routes.admin as Route[] },
  ]) {
    for (const [person, paths] of byPerson(list)) {
      test(`${app} ${locale}, ${person}: no route breaks its policy`, async ({ browser }) => {
        test.setTimeout(180_000);
        const page = await browser.newPage({ baseURL: base });
        await fakeChat(page);
        const refused = await watchPolicy(page);
        if (person !== "guest") {
          const user = await signIn(page, {
            app,
            to: app === "admin" ? "/" : "/learn",
            locale,
            role: person === "account" ? undefined : person,
          });
          if (app === "admin") await setProfileLocale(page, user, locale);
        }
        for (const { path, status = 200 } of paths) {
          const answer = await page.goto(app === "web" ? localized(path, locale) : path);
          expect(answer?.status(), path).toBe(status);
          await expect(page.locator(".skeleton-group")).toHaveCount(0);
          expect(refused, path).toEqual([]);
        }
        await page.close();
      });
    }
  }
}

test("web: the policy allows the players and the two sockets, and nothing else", async ({
  page,
}) => {
  const refused = await watchPolicy(page);
  await page.route(/youtube/, (route) => route.fulfill({ body: "player" }));
  await page.goto(`${WEB_URL}/uz`);

  const open = (url: string) =>
    page.evaluate(
      (address) =>
        new Promise<void>((done) => {
          const socket = new WebSocket(address);
          socket.onerror = socket.onopen = () => done();
        }),
      url,
    );
  const frame = (src: string) =>
    page.evaluate(
      (address) =>
        new Promise<void>((done) => {
          const element = document.createElement("iframe");
          element.onload = () => done();
          element.src = address;
          document.body.append(element);
        }),
      src,
    );
  await open(`${SOCKETS}/api/v1/live/x/chat/ws?ticket=t`);
  await open(`${SOCKETS}/terminal/v1/sessions/x?ticket=t`);
  await frame("https://www.youtube-nocookie.com/embed/abcDEF12345");
  await frame("https://www.youtube.com/embed/abcDEF12345");
  expect(refused).toEqual([]);

  // Without these the checks above would pass with no policy at all.
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", '<img src="x" onerror="window.injected = true">');
    new Image().src = "https://other.example.test/pixel.png";
    try {
      new WebSocket("wss://other.example.test/");
    } catch {
      // Refused by an exception in some versions, by an event in others.
    }
  });
  await frame("https://other.example.test/");
  await expect
    .poll(() => refused.map((text) => text.split(" ")[0]).join(" "))
    .toMatch(/script-src-attr/);
  await expect.poll(() => refused.join("\n")).toMatch(/img-src https:\/\/other/);
  await expect.poll(() => refused.join("\n")).toMatch(/connect-src wss:\/\/other/);
  await expect.poll(() => refused.join("\n")).toMatch(/frame-src https:\/\/other/);
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
});

test("no other page may frame the apps", async ({ page }) => {
  // A page of the fixture API, which has no policy: another origin than both apps.
  await page.goto(`${API_URL}/healthz`);
  for (const address of [`${WEB_URL}/uz`, `${ADMIN_URL}/signin`]) {
    const answer = page.waitForResponse(address);
    await page.evaluate((src) => {
      const frame = document.createElement("iframe");
      frame.src = src;
      document.body.replaceChildren(frame);
    }, address);
    // The app answered; the browser shows its own "refused to connect" page in the frame.
    expect((await answer).status()).toBe(200);
    await expect.poll(() => page.frames()[1]?.url()).toBe("chrome-error://chromewebdata/");
  }
});

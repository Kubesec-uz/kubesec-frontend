import { expect, test, type Page } from "@playwright/test";
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import { LESSON } from "../api/live.ts";
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { click, localized, signIn } from "./helpers.ts";

/**
 * Addresses that once crashed (step 13 bug 1: /live/studio reached /live/[id] and its metadata
 * threw core-api's 400) and a walk over every navigation link per role. Any 5xx fails.
 */

const NOT_FOUND = "Bu sahifa klasterda topilmadi";
const ERROR_PAGE = "Sahifani ochib boʻlmadi";

async function expectNotFound(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: NOT_FOUND }), path).toBeVisible();
}

test.describe("the teacher's studio", () => {
  test("/live/studio takes a teacher to the studio of their next lesson", async ({ page }) => {
    await signIn(page, {
      role: "teacher",
      to: "/live/studio",
      lands: `/live/${LESSON.mineYoutube}/studio`,
    });
    await expect(page.getByRole("heading", { level: 1, name: "Efir studiyasi" })).toBeVisible();
  });

  test("/live/studio tells a learner it is for teachers", async ({ page }) => {
    await signIn(page, { to: "/live/studio" });
    await expect(
      page.getByRole("heading", { level: 1, name: "Bu sahifaga ruxsatingiz yoʻq" }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toContainText("oʻqituvchilar uchun");
    await expect(
      page.getByRole("main").getByRole("link", { name: "Jonli darslar" }),
    ).toHaveAttribute("href", "/uz/live");
  });

  test("/live/studio sends a guest to sign in and back", async ({ page }) => {
    const answer = await page.request.get("/uz/live/studio", { maxRedirects: 0 });
    expect(answer.status()).toBe(307);
    expect(answer.headers().location).toMatch(/\/uz\/login\?callbackUrl=%2Fuz%2Flive%2Fstudio$/);
  });

  test("/live/not-a-uuid is a 404, page and metadata", async ({ page }) => {
    await expectNotFound(page, "/uz/live/not-a-uuid");
    await expect(page).toHaveTitle(/Bu sahifa klasterda topilmadi/);
  });
});

test("route parameters that cannot name anything are a 404, not a server error", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const path of [
    "/live/not-a-uuid",
    "/community/threads/not-a-uuid",
    "/courses/Not_A_Slug",
    "/articles/a--b",
    "/docs/kirish/Not_A_Slug",
    "/verify/%3Cscript%3E",
    "/courses/%E0%A4%A",
  ])
    await expectNotFound(page, localized(path));

  await signIn(page);
  for (const path of [
    "/live/not-a-uuid/studio",
    "/classes/not-a-uuid",
    "/join/%E0%A4%A",
    "/learn/Not_A_Slug",
    "/learn/pod-security-standards/Not_A_Slug",
    "/learn/pod-security-standards/lab/Not_A_Slug",
    "/learn/pod-security-standards/exam/result?attempt=not-a-uuid",
  ])
    await expectNotFound(page, localized(path));
  expect((await page.request.get("/classes/not-a-uuid/gradebook.csv")).status()).toBe(404);
});

test.describe("malformed addresses are a 404 everywhere, signed in or not", () => {
  // Next.js used to answer the ones after the first three with a 500, before proxy.ts ran.
  const BROKEN = ["/%E0%A4%A", "/users/%zz", "/%", "/api/%E0%A4%A", "/%E0%A4%A.png"];
  const FILES = ["/_next/static/%E0%A4%A", "/_next/static/chunks/%zz.js"];
  const apps = [
    {
      app: "web",
      base: WEB_URL,
      paths: [...["uz", "ru", "en"].map((l) => `/${l}/%E0%A4%A`), "/uz/learn/%E0%A4%A"],
    },
    { app: "admin", base: ADMIN_URL, paths: ["/api/ctf/challenges/%E0%A4%A/attachments"] },
  ] as const;
  for (const { app, base, paths } of apps) {
    test.describe(app, () => {
      test.use({ baseURL: base });
      test("signed out, then in", async ({ page }) => {
        const check = async () => {
          for (const path of [...BROKEN, ...FILES, ...paths]) {
            const answer = await page.request.get(base + path, { maxRedirects: 0 });
            expect(answer.status(), path).toBe(404);
          }
          const response = await page.goto(`${base}${app === "web" ? "/ru" : ""}/%E0%A4%A`);
          expect(response?.status()).toBe(404);
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            app === "web" ? webRu.notFound.title : NOT_FOUND,
          );
        };
        await check();
        await signIn(page, app === "admin" ? { app, to: "/" } : {});
        await check();
      });
    });
  }
});

/**
 * Every link of the page's header, navigation, menus (opened one by one) and footer that stays on
 * this app; sign-out links are left alone.
 */
async function navigationLinks(page: Page): Promise<string[]> {
  const origin = new URL(page.url()).origin;
  const found = new Set<string>();
  const read = async () => {
    const hrefs = await page
      .locator("header a[href], nav a[href], aside a[href], footer a[href], [role='menu'] a[href]")
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin !== origin || /sign-?out|logout/.test(url.pathname)) continue;
      url.hash = "";
      found.add(url.toString());
    }
  };
  await read();
  for (const trigger of await page.locator("header button[aria-haspopup='menu']").all()) {
    // Once hydrated: a menu button does nothing before React owns it.
    await click(page, trigger);
    await expect(page.getByRole("menu")).toBeVisible();
    await read();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  }
  return [...found].sort();
}

/** Opens each address; a page of this app must not answer 5xx nor show the error screen. */
async function walk(page: Page, starts: string[]) {
  const links = new Set<string>();
  for (const start of starts) {
    await page.goto(start);
    // The loading screen's header goes when the page streams in: read the page's own.
    await expect(page.locator(".skeleton-group")).toHaveCount(0);
    for (const link of await navigationLinks(page)) links.add(link);
  }
  expect(links.size).toBeGreaterThan(3);
  for (const link of links) {
    const response = await page.goto(link);
    const origin = new URL(link).origin;
    // Signing in leaves for the identity server: not this app's page.
    if (new URL(page.url()).origin !== origin) continue;
    expect(response?.status() ?? 0, link).toBeLessThan(500);
    await expect(page.getByRole("heading", { name: ERROR_PAGE }), link).toHaveCount(0);
  }
  return links;
}

test.describe("every navigation link, as each role", () => {
  test.describe.configure({ timeout: 180_000 });

  test("guest", async ({ page }) => {
    const links = await walk(page, [`${WEB_URL}/uz`]);
    expect([...links]).toContain(`${WEB_URL}/uz/courses`);
  });

  for (const role of ["aziza", "teacher", "moderator", "admin"]) {
    test(`${role === "aziza" ? "learner" : role} in web`, async ({ page }) => {
      await signIn(page, { role });
      const links = await walk(page, [`${WEB_URL}/uz`, `${WEB_URL}/uz/learn`]);
      expect([...links]).toContain(`${WEB_URL}/uz/live`);
    });
  }
});

test.describe("admin app", () => {
  test.use({ baseURL: ADMIN_URL });

  test("ids that cannot be ids are a 404", async ({ page }) => {
    await signIn(page, { app: "admin", to: "/" });
    for (const path of [
      "/users/not-a-uuid",
      "/courses/not-a-uuid",
      "/courses/not-a-uuid/lessons/not-a-uuid",
      "/exams/not-a-uuid",
      "/payments/not-a-uuid",
      "/users/%E0%A4%A",
    ])
      await expectNotFound(page, path);
    expect((await page.request.get("/exports/not-a-uuid/file")).status()).toBe(404);
  });

  test("every navigation link, as an administrator", async ({ page }) => {
    test.setTimeout(180_000);
    await signIn(page, { app: "admin", to: "/" });
    const links = await walk(page, [`${ADMIN_URL}/`]);
    expect([...links]).toContain(`${ADMIN_URL}/users`);
  });
});

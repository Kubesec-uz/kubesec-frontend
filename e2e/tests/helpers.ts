import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Clicks the middle of the element with the real mouse (not `locator.click()`), so an overlay
 * that covers the control (e.g. a stray `touch-target` hit area) makes the test fail.
 */
export async function click(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  // Server-rendered controls do nothing until React hydrates them: wait for React's fiber key
  // on the element (not on elements React does not own, e.g. inside xterm).
  await expect
    .poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__react"))), {
      message: "click target is hydrated",
    })
    .toBe(true);
  const box = await target.boundingBox();
  if (!box) throw new Error("click target is not visible");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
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
 * Signs a new learner (or admin) in through the sign-in form and the fixture's Keycloak. The
 * fixture API keeps its state per user, so every test has its own. `role` is the name before the
 * dot: the fixture gives the admin role to names that start with "admin". `lands`: the address
 * that opens afterwards, when it is not `to`.
 */
export async function signIn(page: Page, { app = "web", to = "/learn", ...more }: SignIn = {}) {
  const { role = app === "admin" ? "admin" : "aziza", lands = to } = more;
  const user = `${role}.${randomUUID().slice(0, 8)}@example.test`;
  const sign = app === "admin" ? "/signin" : "/login";
  await page.goto(`${sign}?callbackUrl=${encodeURIComponent(to)}`);
  if (app === "web") {
    await page.getByLabel("Email").fill(user);
  } else {
    // The admin form has no e-mail field: people type it on Keycloak's page. Name them here.
    await page.route("**/openid-connect/auth?*", (route) => {
      const url = new URL(route.request().url());
      url.searchParams.set("login_hint", user);
      return route.continue({ url: url.href });
    });
  }
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await page.waitForURL((url) => url.pathname + url.search === lands);
  return user;
}

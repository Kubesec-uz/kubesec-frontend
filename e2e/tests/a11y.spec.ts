import { createRequire } from "node:module";
import { LOCALE_COOKIE, locales } from "@kubesec/i18n";
import { expect, test } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { fakeChat, localized, setProfileLocale, signIn, watchErrors } from "./helpers.ts";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

type AxeResult = { id: string; impact: string; nodes: { target: string[] }[] };

const widths = [
  { name: "1440", width: 1440 },
  { name: "390", width: 390 },
];

type Route = { path: string; status?: number; session?: boolean; role?: string };
const all = [
  ...routes.web.map((r: Route) => ({ ...r, app: "web", base: WEB_URL })),
  ...routes.admin.map((r: Route) => ({ ...r, app: "admin", base: ADMIN_URL })),
];

/**
 * Every route in every language at both widths (Russian runs longest). Web takes the language
 * from the address (/uz, /ru, /en); admin from the profile, then the NEXT_LOCALE cookie
 * (frontend D-19.1, D-19.20).
 */
for (const locale of locales) {
  for (const route of all) {
    for (const { name, width } of widths) {
      test(`${route.app} ${route.path} ${locale} @${name}`, async ({ browser }) => {
        const page = await browser.newPage({ baseURL: route.base });
        await fakeChat(page);
        if (route.session) {
          const user = await signIn(page, {
            app: route.app,
            to: route.app === "admin" ? "/" : "/learn",
            locale,
            role: route.role,
          });
          // Admin takes the profile's language first (D-19.20), then the cookie.
          if (route.app === "admin") await setProfileLocale(page, user, locale);
        }
        // Set after signing in, which stays in Uzbek.
        if (route.app === "admin") {
          await page
            .context()
            .addCookies([{ name: LOCALE_COOKIE, value: locale, url: route.base }]);
        }
        const watch = watchErrors(page);
        await page.setViewportSize({ width, height: 900 });
        const path = route.app === "web" ? localized(route.path, locale) : route.path;
        const response = await page.goto(path);
        expect(response?.status()).toBe(route.status ?? 200);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await page.evaluate(() => document.fonts.ready);
        // React reveals streamed parts a moment after `load`: check the page, not its skeleton.
        await expect(page.locator(".skeleton-group")).toHaveCount(0);

        // Nothing may stick out sideways (tables and tab strips scroll inside their own box).
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, "horizontal overflow").toBeLessThanOrEqual(width);

        await page.addScriptTag({ path: axePath });
        const violations = await page.evaluate(async () => {
          // @ts-expect-error axe is injected above
          const result = await window.axe.run(document, {
            resultTypes: ["violations"],
          });
          return result.violations as AxeResult[];
        });
        expect(
          violations.map(
            (v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
          ),
        ).toEqual([]);
        watch.expectNone();
        await page.close();
      });
    }
  }
}

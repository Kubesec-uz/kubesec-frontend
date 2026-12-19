import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { fakeChat, signIn, watchErrors } from "./helpers.ts";

const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

type AxeResult = { id: string; impact: string; nodes: { target: string[] }[] };

const widths = [
  { name: "1440", width: 1440 },
  { name: "390", width: 390 },
];

type Route = { path: string; status?: number; session?: boolean };
const all = [
  ...routes.web.map((r: Route) => ({ ...r, app: "web", base: WEB_URL })),
  ...routes.admin.map((r: Route) => ({ ...r, app: "admin", base: ADMIN_URL })),
];

for (const route of all) {
  for (const { name, width } of widths) {
    test(`${route.app} ${route.path} @${name}`, async ({ browser }) => {
      const page = await browser.newPage({ baseURL: route.base });
      await fakeChat(page);
      if (route.session)
        await signIn(page, { app: route.app, to: route.app === "admin" ? "/" : "/learn" });
      const watch = watchErrors(page);
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(route.status ?? 200);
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

import { collectPageText, findUzbekLeftovers } from "@kubesec/i18n/leftovers";
import { expect, test } from "@playwright/test";
import routes from "../routes.json" with { type: "json" };
import { fakeChat, localized, signIn } from "./helpers.ts";

type Route = { path: string; status?: number; session?: boolean; role?: string };

/**
 * Russian and English pages say nothing in Uzbek (step 19 brief): the platform's own words only.
 * User content (course, lesson and lab texts, names) stays Uzbek in phase 1 and carries its own
 * `lang`, which the check skips; so do code, terminals and [data-i18n-skip].
 */
for (const locale of ["ru", "en"] as const) {
  for (const route of routes.web as Route[]) {
    test(`${route.path} ${locale}`, async ({ page }) => {
      await fakeChat(page);
      if (route.session) await signIn(page, { to: "/learn", locale, role: route.role });
      const response = await page.goto(localized(route.path, locale));
      expect(response?.status()).toBe(route.status ?? 200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator(".skeleton-group")).toHaveCount(0);
      const text = await page.evaluate(collectPageText);
      expect(findUzbekLeftovers(text), "Uzbek words on the page").toEqual([]);
    });
  }
}

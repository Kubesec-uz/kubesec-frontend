import { expect, test } from "@playwright/test";
import { WEB } from "./env.ts";
import { register, signInStaff } from "./people.ts";

/**
 * Step 13 bug 1 on the real stack, where it was found: /live/studio reached /live/[id] and
 * core-api's 400 for the id "studio" crashed the page. The fixture suite covers every route
 * (tests/routes.spec.ts); this checks the same pages against core-api itself.
 */

const NOT_FOUND = "Bu sahifa klasterda topilmadi";
const ERROR_PAGE = "Sahifani ochib boʻlmadi";

test("/live/studio: a guest signs in first, a learner sees no access, a teacher gets a studio or an empty state", async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000);
  const guest = await request.get(`${WEB}/uz/live/studio`, { maxRedirects: 0 });
  expect(guest.status()).toBe(307);
  expect(guest.headers().location).toMatch(/\/uz\/login\?callbackUrl=%2Fuz%2Flive%2Fstudio$/);

  const learner = await register(browser, "Studiya");
  const answer = await learner.page.goto(`${WEB}/live/studio`);
  expect(answer?.status()).toBe(200);
  await expect(
    learner.page.getByRole("heading", { name: "Bu sahifaga ruxsatingiz yoʻq" }),
  ).toBeVisible();
  for (const path of ["/live/not-a-uuid", "/classes/not-a-uuid", "/live/not-a-uuid/studio"]) {
    const response = await learner.page.goto(`${WEB}${path}`);
    expect(response?.status(), path).toBe(404);
    await expect(learner.page.getByRole("heading", { level: 1, name: NOT_FOUND })).toBeVisible();
  }
  await learner.context.close();

  const teacher = await signInStaff(browser, "teacher@kubesec.example");
  const studio = await teacher.page.goto(`${WEB}/live/studio`);
  expect(studio?.status()).toBeLessThan(500);
  await expect(teacher.page.getByRole("heading", { name: ERROR_PAGE })).toHaveCount(0);
  await expect(
    teacher.page
      .getByRole("heading", { name: "Efir studiyasi" })
      .or(
        teacher.page.getByRole("heading", { name: "Efirda yoki rejalashtirilgan darsingiz yoʻq" }),
      ),
  ).toBeVisible();
  await teacher.context.close();
});

import { expect, test, type Browser, type Page } from "@playwright/test";
import { ADMIN, DEV_PASSWORD, WEB, freshStaffCode } from "./env.ts";

/**
 * The admin's live lesson form against the running stack. Its teacher list is core-api's own copy
 * of the roles (kubesec-backend D-114), stored when a person calls the API; core-api's Keycloak
 * client has no right to list a role's members. So the seeded teacher signs in once, then the
 * administrator finds them in the form.
 */

/** Staff sign in with a password and a one-time code, on the sign-in page `start` leads to. */
async function staffSignIn(
  browser: Browser,
  email: string,
  start: (page: Page) => Promise<void>,
  home: string,
) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await start(page);
  await expect(page.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bir martalik kodni kiriting" })).toBeVisible();
  const code = await freshStaffCode();
  await page.getByLabel("Kod raqami").first().click();
  await page.keyboard.type(code);
  await page.getByRole("button", { name: "Tasdiqlash" }).click();
  await page.waitForURL(
    (url) =>
      url.origin === home &&
      !url.pathname.startsWith("/login") &&
      !url.pathname.startsWith("/signin"),
  );
  return { context, page };
}

test("the admin's schedule form finds the seeded teacher once the teacher has signed in, and no learner", async ({
  browser,
}) => {
  // Two staff sign-ins, each waiting for a fresh one-time code (up to 30 s).
  test.setTimeout(150_000);

  // The teacher signs in to web; the dashboard's calls to core-api store the role from the token.
  const teacher = await staffSignIn(
    browser,
    "teacher@kubesec.example",
    async (page) => {
      await page.goto(`${WEB}/login`);
    },
    WEB,
  );
  await expect(teacher.page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await teacher.context.close();

  const admin = await staffSignIn(
    browser,
    "admin@kubesec.example",
    async (page) => {
      await page.goto(ADMIN);
      await page.getByRole("button", { name: "Kirish", exact: true }).click();
    },
    ADMIN,
  );
  const page = admin.page;
  await page.goto(`${ADMIN}/live`);
  await page.getByRole("button", { name: "Dars rejalashtirish" }).click();
  const dialog = page.getByRole("dialog");
  const teachers = dialog.getByRole("radiogroup", { name: "Oʻqituvchi" });
  const search = dialog.getByRole("searchbox", { name: "Ism yoki email boʻyicha qidirish" });

  await search.fill("teacher@kubesec.example");
  await expect(teachers.getByRole("radio", { name: /teacher@kubesec\.example/ })).toHaveCount(1);
  await expect(dialog.getByText("Oʻqituvchilar roʻyxatini olib boʻlmadi")).toHaveCount(0);

  await search.fill("learner@kubesec.example");
  await expect(
    dialog.getByRole("status").filter({ hasText: "oʻqituvchi topilmadi" }),
  ).toBeVisible();
  await admin.context.close();
});

import { expect, test } from "@playwright/test";
import { ADMIN } from "./env.ts";
import { signInStaff } from "./people.ts";

/**
 * The admin's live lesson form against the running stack. Its teacher list is core-api's own copy
 * of the roles (kubesec-backend D-114), stored when a person calls the API; core-api's Keycloak
 * client has no right to list a role's members. So the seeded teacher signs in once, then the
 * administrator finds them in the form.
 */

test("the admin's schedule form finds the seeded teacher once the teacher has signed in, and no learner", async ({
  browser,
}) => {
  // Two staff sign-ins, each waiting for a fresh one-time code (up to 30 s).
  test.setTimeout(150_000);

  // The teacher signs in to web; the dashboard's calls to core-api store the role from the token.
  const teacher = await signInStaff(browser, "teacher@kubesec.example");
  await expect(teacher.page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await teacher.context.close();

  const admin = await signInStaff(browser, "admin@kubesec.example", "admin");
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

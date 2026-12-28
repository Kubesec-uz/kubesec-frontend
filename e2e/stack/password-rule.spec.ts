import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { WEB } from "./env.ts";
import { mailTo } from "./mail.ts";

/**
 * The password rule (backend D-300, frontend D-19.102) in a browser: written under the field on the
 * sign-up page and on the page after a reset link, in the page's language, before and after a password
 * is refused. kubesec-deploy `scripts/test-sign-in.sh` tests what the server refuses.
 */
const LANGUAGES = {
  uz: {
    rule: "Kamida 12 ta istalgan belgi. Emailingiz parol boʻla olmaydi.",
    tooShort: "Parol yaroqsiz: kamida 12 ta belgi boʻlishi kerak.",
    common: "Bu parol koʻp ishlatiladi va uni topish oson. Boshqa parol tanlang.",
    isEmail: "Parol yaroqsiz: email bilan bir xil boʻlmasligi kerak.",
    signUpTab: "Roʻyxatdan oʻtish",
    forgot: "Parolni unutdingizmi?",
    name: "Ism familiya",
    resetSubject: "Parolni tiklash — KubeSec.uz",
  },
  ru: {
    rule: "Не меньше 12 символов, любых. Ваш email не может быть паролем.",
    tooShort: "Недопустимый пароль: символов должно быть не меньше 12.",
    common: "Этот пароль слишком распространён, его легко подобрать. Придумайте другой.",
    isEmail: "Недопустимый пароль: он не должен совпадать с email.",
    signUpTab: "Регистрация",
    forgot: "Забыли пароль?",
    name: "Имя и фамилия",
    resetSubject: "Восстановление пароля — KubeSec.uz",
  },
  en: {
    rule: "At least 12 characters, of any kind. Your email cannot be the password.",
    tooShort: "Invalid password: must be at least 12 characters long.",
    common: "This password is too common and easy to guess. Choose another one.",
    isEmail: "Invalid password: must not be the same as your email.",
    signUpTab: "Sign up",
    forgot: "Forgot password?",
    name: "Full name",
    resetSubject: "Reset your password — KubeSec.uz",
  },
} as const;

const SHORT = "elevenchars";
/** Long enough, but in kubesec-backend infra/keycloak/common-passwords.txt. */
const COMMON = "123456789012";

for (const [language, words] of Object.entries(LANGUAGES)) {
  test(`sign-up and a new password show the rule in ${language} and refuse what breaks it`, async ({
    page,
    browser,
    request,
  }) => {
    const email = `parol.${language}.${randomUUID().slice(0, 8)}@kubesec.example`;
    /** Types it into `field`, sends the form and reads the refusal; the rule stays in sight. */
    async function expectRefused(at: typeof page, field: string, password: string, why: string) {
      await at.locator(`input[name="${field}"]`).fill(password);
      const again = at.locator('input[name="password-confirm"]:not([type="hidden"])');
      if (await again.count()) await again.fill(password);
      await at.locator('button[type="submit"]').click();
      await expect(at.getByRole("alert")).toHaveText(why);
      await expect(at.getByText(words.rule)).toBeVisible();
    }

    await page.goto(`${WEB}/${language}/login`);
    await page.getByRole("link", { name: words.signUpTab, exact: true }).click();
    await page.getByLabel(words.name).fill("Parol Sinov");
    await page.getByLabel("Email").fill(email);
    await expect(page.locator('input[name="password"]')).toHaveAccessibleDescription(words.rule);
    await expectRefused(page, "password", SHORT, words.tooShort);
    await expectRefused(page, "password", COMMON, words.common);
    await expectRefused(page, "password", email, words.isEmail);
    // Twelve small letters are enough: no kind of character is asked for.
    await page.locator('input[name="password"]').fill("twelveletter");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => url.origin === new URL(WEB).origin);

    const context = await browser.newContext();
    const reset = await context.newPage();
    await reset.goto(`${WEB}/${language}/login`);
    await reset.getByRole("link", { name: words.forgot }).click();
    await reset.getByLabel("Email").fill(email);
    await reset.locator('button[type="submit"]').click();
    const mail = await mailTo(request, email, words.resetSubject);
    const link = /href="([^"]*action-token[^"]*)"/.exec(mail.HTML)?.[1]?.replaceAll("&amp;", "&");
    expect(link, "the reset link").toBeTruthy();
    await reset.goto(link!);
    const field = reset.locator('input[name="password-new"]');
    await expect(field).toHaveAccessibleDescription(words.rule);
    await expectRefused(reset, "password-new", SHORT, words.tooShort);
    await expectRefused(reset, "password-new", COMMON, words.common);
    await expectRefused(reset, "password-new", email, words.isEmail);
    await field.fill("anotherletters");
    await reset.locator('input[name="password-confirm"]').fill("anotherletters");
    await reset.locator('button[type="submit"]').click();
    await expect(field).toBeHidden();
    await context.close();
  });
}

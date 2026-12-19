import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { DEV_PASSWORD, WEB, freshStaffCode } from "./env.ts";

/**
 * Classrooms and live lessons against the running stack (the fake live provider:
 * KUBESEC_LIVE_FAKE=true): a teacher makes a class, a student joins by its code, the teacher
 * assigns a lesson, the student does it, the teacher sees the progress; then a live lesson goes
 * through its life with a chat message. Written for the lead to run; it is not part of the
 * fixture-API suites.
 */

const COURSE = "namuna-kurs-1";
const PASSWORD = () => `Sinov-${randomUUID()}`;
/** Names of this run: the seeded teacher keeps the classes and lessons of earlier runs. */
const RUN = randomUUID().slice(0, 6);
const CLASS = `Sinov sinfi ${RUN}`;
const LIVE_CLASS = `Efir sinfi ${RUN}`;
const LESSON = `Efir sinovi ${RUN}`;

/** Registers a new learner through the identity server's page and lands on the dashboard. */
async function register(browser: Browser, name: string) {
  const context = await browser.newContext({ baseURL: WEB });
  const page = await context.newPage();
  const email = `${name.toLowerCase()}.${randomUUID().slice(0, 8)}@kubesec.example`;
  await page.goto(WEB);
  await page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }).click();
  await page.getByLabel("Ism familiya").fill(`${name} Sinov`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parol", { exact: true }).fill(PASSWORD());
  await page.getByRole("button", { name: "Roʻyxatdan oʻtish" }).click();
  await page.waitForURL(`${WEB}/learn`);
  return { context, page, email };
}

/**
 * Signs in the seeded teacher (realm role `teacher`, which creating a class and scheduling a lesson
 * need; a registered learner does not have it). Staff sign in with a one-time code.
 */
async function signInTeacher(browser: Browser) {
  const context = await browser.newContext({ baseURL: WEB });
  const page = await context.newPage();
  await page.goto(`${WEB}/login`);
  await expect(page.getByRole("heading", { name: "Qaytganingizdan xursandmiz" })).toBeVisible();
  await page.getByLabel("Email").fill("teacher@kubesec.example");
  await page.getByLabel("Parol", { exact: true }).fill(DEV_PASSWORD);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bir martalik kodni kiriting" })).toBeVisible();
  const code = await freshStaffCode();
  await page.getByLabel("Kod raqami").first().click();
  await page.keyboard.type(code);
  await page.getByRole("button", { name: "Tasdiqlash" }).click();
  await page.waitForURL((url) => url.origin === WEB && !url.pathname.startsWith("/login"));
  return { context, page };
}

/** The class page's join code, read from the teacher's page. */
async function codeOf(page: Page) {
  const code = (await page.getByTestId("join-code").textContent())?.trim();
  expect(code, "the join code").toMatch(/^[A-Z2-9]{8}$/);
  return code!;
}

test("a class: the teacher creates it, a student joins by code, the teacher assigns a lesson, the student completes it, the teacher sees the progress", async ({
  browser,
}) => {
  const teacher = await signInTeacher(browser);
  const student = await register(browser, "Talaba");

  // The teacher creates a class.
  await teacher.page.goto(`${WEB}/classes`);
  await teacher.page.getByRole("button", { name: /sinf yaratish/ }).click();
  await teacher.page.getByLabel("Sinf nomi").fill(CLASS);
  await teacher.page.getByRole("button", { name: "Yaratish" }).click();
  await expect(teacher.page.getByRole("heading", { name: CLASS, level: 1 })).toBeVisible();
  const classUrl = teacher.page.url();
  const code = await codeOf(teacher.page);

  // The student joins with the code.
  await student.page.goto(`${WEB}/classes`);
  await student.page.getByLabel("Sinf kodi").fill(code);
  await student.page.getByRole("button", { name: "Qoʻshilish" }).click();
  await expect(student.page.getByRole("heading", { name: CLASS, level: 1 })).toBeVisible();

  // The teacher assigns a lesson of the sample course (a text or video lesson completes at once).
  await teacher.page.reload();
  await expect(teacher.page.getByRole("heading", { name: /Aʼzolar \(2\)/ })).toBeVisible();
  await teacher.page.locator("form select").nth(1).selectOption({ index: 0 });
  const lessonSelect = teacher.page.getByLabel("Dars tanlang");
  await expect(lessonSelect).toBeEnabled();
  const option = lessonSelect.locator("option", { hasText: /\((text|video)\)/ }).first();
  const lesson = (await option.textContent())!.replace(/\s*\((text|video)\)$/, "");
  await lessonSelect.selectOption({ label: (await option.textContent())! });
  await teacher.page.getByRole("button", { name: "Topshiriqni yuborish" }).click();
  await expect(teacher.page.getByText("Topshiriq yuborildi").first()).toBeVisible();

  // The student sees it, opens the course, enrols and completes the lesson.
  await student.page.goto(`${classUrl}?tab=assignments`);
  await expect(student.page.getByText(lesson).first()).toBeVisible();
  await expect(student.page.getByText("Kutilmoqda").first()).toBeVisible();
  await student.page.getByRole("link", { name: "Ochish" }).first().click();
  await student.page.getByRole("button", { name: "Kursga yozilish" }).first().click();
  await student.page.waitForURL(new RegExp(`/learn/${COURSE}`));
  await student.page.getByRole("link", { name: lesson }).first().click();
  await student.page.getByRole("button", { name: "Darsni tugatdim" }).click();
  await expect(student.page.getByText("Dars tugatildi")).toBeVisible();

  // The student's status turns to "done"; the teacher's gradebook follows.
  await student.page.goto(`${classUrl}?tab=assignments`);
  await expect(student.page.getByText("Bajarildi")).toBeVisible();
  await teacher.page.goto(classUrl);
  const book = teacher.page.getByRole("region", { name: "Baholar jurnali" });
  await expect(book.getByText("Bajarildi")).toBeVisible();

  await teacher.context.close();
  await student.context.close();
});

test("a live lesson on the fake provider: scheduled by the teacher, joined by a student, chat works, then it ends", async ({
  browser,
}) => {
  const teacher = await signInTeacher(browser);
  const student = await register(browser, "Talaba");

  // A class so that both are in it, and a lesson that starts in a few minutes.
  await teacher.page.goto(`${WEB}/classes`);
  await teacher.page.getByRole("button", { name: /sinf yaratish/ }).click();
  await teacher.page.getByLabel("Sinf nomi").fill(LIVE_CLASS);
  await teacher.page.getByRole("button", { name: "Yaratish" }).click();
  const code = await codeOf(teacher.page);
  await student.page.goto(`${WEB}/classes`);
  await student.page.getByLabel("Sinf kodi").fill(code);
  await student.page.getByRole("button", { name: "Qoʻshilish" }).click();
  await expect(student.page.getByRole("heading", { name: LIVE_CLASS, level: 1 })).toBeVisible();

  await teacher.page.goto(`${WEB}/live`);
  await teacher.page.getByLabel("Dars nomi").fill(LESSON);
  const soon = new Date(Date.now() + 5 * 60_000 + 5 * 60 * 60_000); // Tashkent wall clock, UTC+5
  await teacher.page.getByLabel("Boshlanish vaqti").fill(soon.toISOString().slice(0, 16));
  await teacher.page.locator("form select").nth(1).selectOption({ label: LIVE_CLASS });
  await teacher.page.getByRole("button", { name: "Rejalashtirish" }).click();
  await expect(teacher.page.getByText("Dars rejalashtirildi").first()).toBeVisible();

  // The teacher opens the studio of the lesson and goes on air.
  await teacher.page.goto(`${WEB}/live`);
  await teacher.page.getByRole("link", { name: LESSON }).first().click();
  await teacher.page.waitForURL(/\/live\/[0-9a-f-]{36}$/);
  const lessonUrl = teacher.page.url();
  await teacher.page.goto(`${lessonUrl}/studio`);
  await expect(
    teacher.page.getByRole("heading", { name: "Efir studiyasi", level: 1 }),
  ).toBeVisible();
  await teacher.page.getByRole("button", { name: "Efirni boshlash" }).click();
  await expect(teacher.page.getByText("EFIRDA", { exact: true })).toBeVisible();

  // The student joins: the player and the chat.
  await student.page.goto(lessonUrl);
  await expect(student.page.getByText("JONLI", { exact: true })).toBeVisible();
  const input = student.page.getByLabel("Xabar", { exact: true });
  await expect(input).toBeEnabled({ timeout: 20_000 });
  await input.fill("Salom, ustoz!");
  await input.press("Enter");
  await expect(student.page.getByText("Salom, ustoz!")).toHaveCount(1);
  // The teacher's studio sees a question once the student asks it.
  await student.page.getByRole("tab", { name: /Savollar/ }).click();
  await student.page.getByPlaceholder("Savolingizni yozing…").fill("Bu dars yozib olinadimi?");
  await student.page.getByRole("button", { name: "Savol", exact: true }).click();
  await expect(student.page.getByText("Kutilmoqda")).toBeVisible();
  await expect(teacher.page.getByText("Bu dars yozib olinadimi?")).toBeVisible({ timeout: 20_000 });
  await teacher.page.getByRole("button", { name: "Tasdiqlash" }).click();

  // The teacher ends it: the student's page follows to "Dars yakunlandi".
  await teacher.page.getByRole("button", { name: "Efirni tugatish" }).click();
  await teacher.page.getByRole("dialog").getByRole("button", { name: "Efirni tugatish" }).click();
  await expect(student.page.getByText("Dars yakunlandi")).toBeVisible({ timeout: 20_000 });

  await teacher.context.close();
  await student.context.close();
});

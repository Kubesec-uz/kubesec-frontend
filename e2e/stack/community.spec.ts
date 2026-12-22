import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN, WEB } from "./env.ts";
import { register, signInStaff } from "./people.ts";

/**
 * The community screens against the running stack (follow-up 12e, core-api D-117): a learner asks
 * a question and another one replies; the asker's notification opens the thread; the seeded
 * moderator hides the reply, which its author still sees marked and nobody else sees, then the
 * question. A teacher hides comments only on the lesson their class has. The admin app's role
 * editor gives the moderator role, which makes a staff member of its holder. Written for the lead
 * to run; it is not part of the fixture-API suites.
 */

/** The sample course of kubesec-backend's seed/dev.sql: its slug and its title. */
const COURSE = "namuna-kurs-1";
const COURSE_TITLE = "[KURS NOMI] 1";
/** Names of this run: the stack keeps the questions and classes of earlier runs. */
const RUN = randomUUID().slice(0, 6);

const item = (page: Page, text: string) => page.locator("main li", { hasText: text });
const toasts = (page: Page) => page.getByRole("region", { name: /Bildirishnomalar/ });

async function confirmHide(page: Page, dialog: string) {
  const confirm = page.getByRole("dialog", { name: dialog });
  await confirm.getByRole("button", { name: "Yashirish" }).click();
  await expect(confirm).toBeHidden();
}

test("forum: a question, a reply, the notification, a moderator hides the reply and the question, the authors still see theirs", async ({
  browser,
}) => {
  // One staff sign-in (up to 30 s for a fresh one-time code) and the worker's notification.
  test.setTimeout(180_000);
  const asker = await register(browser, "Savolchi");
  const replier = await register(browser, "Javobchi");

  // The question.
  const title = `Stek sinovi savoli ${RUN}`;
  await asker.page.goto(`${WEB}/community?tab=forum`);
  await asker.page.getByRole("button", { name: "Savol berish" }).click();
  const dialog = asker.page.getByRole("dialog", { name: "Yangi savol" });
  await dialog.getByRole("textbox", { name: "Sarlavha" }).fill(title);
  await dialog.getByRole("textbox", { name: "Teg" }).fill("#Sinov");
  await dialog.getByRole("textbox", { name: "Savolingiz" }).fill("Birinchi qator\nIkkinchi qator");
  await dialog.getByRole("button", { name: "Joylash" }).click();
  await asker.page.waitForURL(/\/community\/threads\/[0-9a-f-]{36}$/);
  const thread = asker.page.url();
  await expect(asker.page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(asker.page.locator("article")).toContainText("Ikkinchi qator");
  await asker.page.goto(`${WEB}/community?tab=forum&tag=sinov`);
  await expect(asker.page.getByRole("link", { name: title })).toBeVisible();

  // The reply.
  const answer = `Javob matni ${RUN}`;
  await replier.page.goto(thread);
  await replier.page.getByRole("textbox", { name: "Javobingiz" }).fill(answer);
  await replier.page.getByRole("button", { name: "Javob berish" }).click();
  await expect(item(replier.page, answer)).toBeVisible();
  await expect(replier.page.getByRole("heading", { name: "Javoblar (1)" })).toBeVisible();

  // The asker's notification (written by the worker) opens the thread.
  const notification = asker.page.getByRole("link", { name: "Forumda javob" });
  await expect(async () => {
    await asker.page.goto(`${WEB}/notifications`);
    await expect(notification).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  await expect(asker.page.getByRole("main")).toContainText(
    "Javobchi Sinov savolingizga javob berdi",
  );
  await notification.click();
  await asker.page.waitForURL(thread);
  await expect(item(asker.page, answer)).toBeVisible();

  // The moderator hides the reply.
  const moderator = await signInStaff(browser, "moderator@kubesec.example");
  await moderator.page.goto(thread);
  await item(moderator.page, answer)
    .getByRole("button", { name: /izohini yashirish/ })
    .click();
  await confirmHide(moderator.page, "Izoh yashirilsinmi?");
  await expect(toasts(moderator.page)).toContainText("Izoh yashirildi");
  await expect(item(moderator.page, answer)).toHaveCount(0);
  await expect(moderator.page.getByText("Hali javob yoʻq.")).toBeVisible();

  // Its author still sees it, marked; the asker does not.
  await replier.page.reload();
  await expect(item(replier.page, answer)).toContainText(
    "Moderator yashirgan · faqat siz koʻrasiz",
  );
  await asker.page.reload();
  await expect(item(asker.page, answer)).toHaveCount(0);
  await expect(asker.page.getByText("Hali javob yoʻq.")).toBeVisible();

  // The moderator hides the question: gone from the forum and a 404 for others; its author still
  // opens it, told so, without a reply form.
  await moderator.page.getByRole("button", { name: "Mavzuni yashirish" }).click();
  await confirmHide(moderator.page, "Mavzu yashirilsinmi?");
  await moderator.page.waitForURL(/\/community\?tab=forum$/);
  await expect(toasts(moderator.page)).toContainText("Mavzu yashirildi");
  await expect(moderator.page.getByRole("link", { name: title })).toHaveCount(0);
  await asker.page.reload();
  await expect(asker.page.getByRole("status")).toContainText("Bu savolni moderator yashirdi");
  await expect(asker.page.getByRole("textbox", { name: "Javobingiz" })).toHaveCount(0);
  expect((await replier.page.goto(thread))?.status()).toBe(404);

  for (const person of [asker, replier, moderator]) await person.context.close();
});

test("lesson comments: a teacher hides them only on the lesson their class has", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const teacher = await signInStaff(browser, "teacher@kubesec.example");
  const student = await register(browser, "Izohchi");

  // The teacher's class gets one lesson of the sample course: its text lesson.
  await teacher.page.goto(`${WEB}/classes`);
  await teacher.page.getByRole("button", { name: /sinf yaratish/ }).click();
  await teacher.page.getByLabel("Sinf nomi").fill(`Izoh sinfi ${RUN}`);
  await teacher.page.getByRole("button", { name: "Yaratish" }).click();
  await expect(
    teacher.page.getByRole("heading", { name: `Izoh sinfi ${RUN}`, level: 1 }),
  ).toBeVisible();
  // By role: the field's <label> wraps the select, so its label text also holds the chosen option.
  await teacher.page
    .getByRole("combobox", { name: "Kurs", exact: true })
    .selectOption({ label: COURSE_TITLE });
  const lessonSelect = teacher.page.getByRole("combobox", { name: "Dars tanlang" });
  await expect(lessonSelect).toBeEnabled();
  await lessonSelect.selectOption({ label: "[DARS] Matn (Matn)" });
  await teacher.page.getByRole("button", { name: "Topshiriqni yuborish" }).click();
  await expect(teacher.page.getByText("Topshiriq yuborildi").first()).toBeVisible();

  // A learner of the course comments on that lesson and on its quiz. The stack keeps every class
  // of earlier runs, and classroom-live.spec.ts gives the same teacher a text or video lesson, so
  // the lesson nobody assigns is the quiz.
  await student.page.goto(`${WEB}/courses/${COURSE}`);
  await student.page.getByRole("button", { name: "Kursga yozilish" }).first().click();
  await student.page.waitForURL(new RegExp(`/learn/${COURSE}`));
  const onText = `Matn darsiga izoh ${RUN}`;
  const onQuiz = `Test darsiga izoh ${RUN}`;
  for (const [lesson, text] of [
    ["matn", onText],
    ["test-01", onQuiz],
  ] as const) {
    await student.page.goto(`${WEB}/learn/${COURSE}/${lesson}`);
    await student.page.getByRole("textbox", { name: "Izohingiz" }).fill(text);
    await student.page.getByRole("button", { name: "Yuborish", exact: true }).click();
    await expect(item(student.page, text)).toBeVisible();
  }

  // The teacher reads lessons as a learner of the course does.
  await teacher.page.goto(`${WEB}/courses/${COURSE}`);
  const enrol = teacher.page.getByRole("button", { name: "Kursga yozilish" }).first();
  if (await enrol.isVisible()) {
    await enrol.click();
    await teacher.page.waitForURL(new RegExp(`/learn/${COURSE}`));
  }
  await teacher.page.goto(`${WEB}/learn/${COURSE}/test-01`);
  await expect(item(teacher.page, onQuiz)).toBeVisible();
  await expect(teacher.page.getByRole("button", { name: /yashirish/i })).toHaveCount(0);

  await teacher.page.goto(`${WEB}/learn/${COURSE}/matn`);
  await item(teacher.page, onText)
    .getByRole("button", { name: /izohini yashirish/ })
    .click();
  await confirmHide(teacher.page, "Izoh yashirilsinmi?");
  await expect(item(teacher.page, onText)).toHaveCount(0);

  await student.page.goto(`${WEB}/learn/${COURSE}/matn`);
  await expect(item(student.page, onText)).toContainText(
    "Moderator yashirgan · faqat siz koʻrasiz",
  );

  for (const person of [teacher, student]) await person.context.close();
});

test("the admin app gives a learner the moderator role; their next sign-in asks them to set up a one-time code", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const learner = await register(browser, "Rolchi");
  await learner.context.close();

  const admin = await signInStaff(browser, "admin@kubesec.example", "admin");
  await admin.page.goto(`${ADMIN}/users?q=${encodeURIComponent(learner.email)}`);
  await admin.page.getByRole("link", { name: "Rolchi Sinov" }).click();
  await expect(admin.page.getByRole("heading", { level: 1 })).toHaveText("Rolchi Sinov");
  const role = admin.page.getByRole("checkbox", {
    name: "Moderator (forum va izohlarni yashiradi)",
  });
  await expect(role).not.toBeChecked();
  await admin.page.locator("label", { hasText: "Moderator" }).click();
  await admin.page.getByRole("button", { name: "Rollarni saqlash" }).click();
  // Said so (the form lost this once the save revalidated the page; fixed in this follow-up).
  await expect(admin.page.getByRole("status").filter({ hasText: "Saqlandi" })).toBeVisible();
  await expect(role).toBeChecked();
  await admin.page.reload();
  await expect(role).toBeChecked();
  await admin.context.close();

  // The role holds `staff` (core-api D-62, D-117): a password is no longer enough.
  const context = await browser.newContext({ baseURL: WEB });
  const page = await context.newPage();
  await page.goto(`${WEB}/login`);
  await page.getByLabel("Email").fill(learner.email);
  await page.getByLabel("Parol", { exact: true }).fill(learner.password);
  await page.getByRole("button", { name: "Kirish", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ikki bosqichli himoyani sozlash" }),
  ).toBeVisible();
  expect(new URL(page.url()).origin).not.toBe(WEB);
  await context.close();
});

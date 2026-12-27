import { locales } from "@kubesec/i18n";
import { expect, test } from "@playwright/test";
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import { CLASS_OTHER, CLASS_TEACHER } from "../api/classroom.ts";
import { id } from "../api/http.ts";
import { LESSON } from "../api/live.ts";
import { REVIEW_NOTE, SEED_TEACHER } from "../api/teach.ts";
import { ADMIN_URL } from "./env.ts";
import { click, expectAccessible, localized, signIn, watchErrors, middleOf } from "./helpers.ts";
import { field, fill, teachControl, teacher, WEB } from "./teach.ts";

/**
 * The teacher's area of the web app (step 21) against the fixture API (api/teach.ts and
 * api/classroom.ts): who may open it, the home page in three languages, the class page's new
 * parts (progress, lab and quiz assignments, the teacher's own announcements), the teacher's
 * public page and the administrator's switch that hides it.
 */

const CLASS = `/classes/${CLASS_TEACHER}`;
const STUDENT = id(0xa110);
const uz = WEB.uz;

/** A 1×1 PNG: the smallest file the browser shows and the API takes. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("who may open the teacher's area", () => {
  for (const role of ["aziza", "admin", "moderator"]) {
    test(`${role === "aziza" ? "a learner" : `the ${role} role alone`} gets the not-allowed page`, async ({
      page,
    }) => {
      await signIn(page, { role });
      for (const path of ["/teach", "/teach/content", "/teach/profile"]) {
        await page.goto(localized(path));
        const main = page.getByRole("main");
        await expect(main.getByText(uz.teach.onlyTeachers)).toBeVisible();
        await expect(main.getByTestId("teach-class")).toHaveCount(0);
        await expect(main.getByTestId("content-course")).toHaveCount(0);
        await expect(main.getByTestId("profile-address")).toHaveCount(0);
      }
      // No way in from the classes page either.
      await page.goto(localized("/classes"));
      await expect(page.getByRole("link", { name: uz.teach.mode, exact: true })).toHaveCount(0);
    });
  }

  test("a teacher gets in from the classes page; another teacher's class is not found", async ({
    page,
  }) => {
    await teacher(page, "/classes");
    await click(page, page.getByRole("link", { name: uz.teach.mode, exact: true }));
    await page.waitForURL((url) => url.pathname === localized("/teach"));
    await expect(page.getByRole("heading", { level: 1, name: uz.teach.title })).toBeVisible();

    // A class the caller has no part in: the API says 404 and so does the page.
    for (const path of [`/classes/${CLASS_OTHER}`, `/classes/${CLASS_OTHER}/students/${STUDENT}`]) {
      const response = await page.goto(localized(path));
      expect(response?.status()).toBe(404);
    }
    // Somebody who is not a student of the class.
    const stranger = await page.goto(localized(`${CLASS}/students/${id(0xa1ff)}`));
    expect(stranger?.status()).toBe(404);
  });
});

for (const locale of locales) {
  test(`the teacher's home in ${locale}`, async ({ page }) => {
    const errors = watchErrors(page);
    const t = WEB[locale].teach;
    await teacher(page, "/teach", locale);
    const main = page.getByRole("main");
    await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();

    // My classes: the students, the average, the next live lesson.
    const classes = main.getByTestId("teach-class");
    await expect(classes).toHaveCount(2);
    await expect(
      classes.first().getByRole("link", { name: "Kubernetes xavfsizligi" }),
    ).toHaveAttribute("href", localized(CLASS, locale));
    await expect(classes.first().getByRole("progressbar")).toHaveAttribute("aria-valuenow", "64");
    await expect(classes.nth(1)).toContainText(t.home.classes.noLive);

    // Today's and the coming live lessons open their studio.
    const live = main.getByTestId("teach-live");
    await expect(live).toHaveCount(2);
    await expect(
      live.first().getByRole("link", {
        name: fill(t.home.live.studioFor, { title: "Efir studiyasi sinovi (YouTube)" }),
      }),
    ).toHaveAttribute("href", localized(`/live/${LESSON.mineYoutube}/studio`, locale));

    // "To grade" is the list of assignments past their deadline: nothing is graded by hand.
    await expect(main.getByRole("heading", { name: t.home.overdue.title })).toBeVisible();
    const overdue = main.getByTestId("teach-overdue-item");
    await expect(overdue).toHaveCount(2);
    await expect(overdue.first().getByRole("link", { name: "Bobur Aliyev" })).toHaveAttribute(
      "href",
      localized(`${CLASS}/students/${STUDENT}`, locale),
    );
    await expect(overdue.first()).toContainText(t.home.overdue.noLate);
    await expect(overdue.nth(1)).toContainText(t.home.overdue.late);

    // 7 days when nothing is chosen.
    await expect(main.getByTestId("teach-stuck-item")).toHaveCount(3);

    // My drafts with their state; a returned one with the reviewer's note.
    const drafts = main.getByTestId("teach-draft");
    await expect(drafts).toHaveCount(5);
    const returned = drafts.filter({ hasText: "[УРОК 1]" });
    await expect(returned).toContainText(t.state.returned);
    await expect(returned).toContainText(REVIEW_NOTE);
    await expect(drafts.filter({ hasText: "[DARS 3]" })).toContainText(t.state.submitted);
    await expect(drafts.filter({ hasText: "Pod xavfsizligi: kirish" })).toContainText(
      t.home.drafts.visual,
    );

    await expectAccessible(page, 1440);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectAccessible(page, 390);
    errors.expectNone();
  });
}

test("the days of the stuck students: 3, 7, 14 or 30", async ({ page }) => {
  const t = uz.teach.home.stuck;
  await teacher(page, "/teach");
  const main = page.getByRole("main");
  const choices = main.getByRole("navigation", { name: t.days });
  const stuck = main.getByTestId("teach-stuck-item");
  for (const [days, students] of [
    [3, 4],
    [14, 2],
    [30, 1],
    [7, 3],
  ] as const) {
    await click(
      page,
      choices.getByRole("link", { name: fill(t.option, { n: days }), exact: true }),
    );
    await page.waitForURL((url) => url.searchParams.get("days") === String(days));
    await expect(stuck).toHaveCount(students);
    await expect(
      choices.getByRole("link", { name: fill(t.option, { n: days }), exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(main.getByText(fill(t.text, { days }))).toBeVisible();
  }
  // Someone who has never done anything, and the link to their progress.
  await click(page, choices.getByRole("link", { name: fill(t.option, { n: 30 }), exact: true }));
  await expect(stuck).toHaveCount(1);
  await expect(stuck).toContainText(t.never);
  await click(
    page,
    stuck.getByRole("link", { name: fill(t.openFor, { name: "Feruza Tursunova" }) }),
  );
  await page.waitForURL((url) => url.pathname === localized(`${CLASS}/students/${id(0xa113)}`));
  // A number outside the list is the default, not an error page.
  const odd = await page.goto(localized("/teach?days=999"));
  expect(odd?.status()).toBe(200);
  await expect(stuck).toHaveCount(3);
});

test("the class page: progress by lesson, by course, and one student's", async ({ page }) => {
  const errors = watchErrors(page);
  const t = uz.classes;
  await teacher(page, CLASS);
  const main = page.getByRole("main");
  const progress = main.locator("#progress");
  await expect(progress.getByRole("heading", { name: t.progressByLesson.title })).toBeVisible();
  const lessons = progress.getByRole("table", {
    name: fill(t.progressByLesson.lessonsOf, { title: "Pod Security Standards" }),
  });
  await expect(lessons.getByRole("row")).toHaveCount(7);
  await expect(lessons.getByRole("row").nth(1)).toContainText(
    fill(t.progressByLesson.of, { n: 5, total: 5 }),
  );

  // One course (the class has assignments from one, so there is nothing to choose from: the
  // address is what the selector would send). A course nobody was assigned has nothing.
  await page.goto(localized(`${CLASS}?course=${id(0x102)}`));
  await expect(lessons.getByRole("row")).toHaveCount(7);
  await page.goto(localized(`${CLASS}?course=${id(0x1ff)}`));
  await expect(progress.getByText(t.progressByLesson.empty)).toBeVisible();
  await page.goto(localized(CLASS));
  await expectAccessible(page, 1440);

  // From the roster to one student's page.
  await click(
    page,
    main.getByRole("link", { name: fill(t.roster.progressOf, { name: "Bobur Aliyev" }) }),
  );
  await page.waitForURL((url) => url.pathname === localized(`${CLASS}/students/${STUDENT}`));
  await expect(page.getByRole("heading", { level: 1, name: "Bobur Aliyev" })).toBeVisible();
  const student = page.getByRole("main");
  await expect(student.getByText("67%")).toBeVisible();
  await expect(student.getByRole("table", { name: t.student.assignments })).toBeVisible();
  const own = student.getByRole("table", {
    name: fill(t.student.lessonsOf, { title: "Pod Security Standards" }),
  });
  await expect(own.getByRole("row")).toHaveCount(6);
  await expect(own.getByRole("row").nth(1)).toContainText(t.student.done);
  await expect(own.getByRole("row").nth(3)).toContainText(t.student.started);
  await expect(own.getByRole("row").nth(5)).toContainText(t.student.notStarted);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  errors.expectNone();
});

test("an assignment that names a lab, and one that names a quiz, with a deadline", async ({
  page,
}) => {
  const t = uz.classes.assign;
  await teacher(page, CLASS);
  const main = page.getByRole("main");
  const form = main.locator("form", {
    has: page.getByRole("button", { name: t.submit, exact: true }),
  });
  const sent = page.getByText(t.sent, { exact: true });

  // A choice made before React hydrates the form is lost.
  await middleOf(field(form, t.kind));
  await field(form, t.kind).selectOption("lab");
  await expect(form.getByText(t.labNote)).toBeVisible();
  await form.getByLabel(t.pickLab).selectOption({ label: "Pod loglarini oʻqing" });
  await form.getByLabel(t.due).fill("2027-01-15T18:00");
  await click(page, form.getByRole("button", { name: t.submit, exact: true }));
  await expect(sent.first()).toBeVisible();
  await expect(main.getByText("Pod loglarini oʻqing").first()).toBeVisible();
  // The lab now has its row in the progress view.
  await expect(
    main.locator("#progress").getByRole("table", { name: uz.classes.progressByLesson.labs }),
  ).toContainText("Pod loglarini oʻqing");

  // Only the quiz lessons of the course are offered.
  await field(form, t.kind).selectOption("quiz");
  await field(form, t.course).selectOption({ label: "Pod Security Standards" });
  const quiz = form.getByLabel(t.pickQuiz);
  await expect(quiz).toBeEnabled();
  await expect(quiz.getByRole("option")).toHaveText(["Modul testi"]);
  await click(page, form.getByRole("button", { name: t.submit, exact: true }));
  await expect(main.getByText("Modul testi").first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
});

test("announcements: the author changes and deletes their own, not a colleague's", async ({
  page,
}) => {
  const t = uz.classes.announcements;
  await teacher(page, CLASS);
  const main = page.getByRole("main");
  const items = main.getByTestId("announcement");
  await expect(items).toHaveCount(2);
  const mine = items.filter({ hasText: "Juma kuni amaliy mashgʻulot boʻladi." });
  const other = items.filter({ hasText: "Kelasi hafta dars jadvali oʻzgaradi." });
  await expect(other.getByRole("button")).toHaveCount(0);

  await click(page, mine.getByRole("button", { name: t.edit }));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(t.editTitle);
  await expectAccessible(page, 1440);
  await dialog.getByLabel(t.body).fill("[OʻZGARTIRILGAN EʼLON]");
  await click(page, dialog.getByRole("button", { name: t.save, exact: true }));
  await expect(dialog).toHaveCount(0);
  const edited = items.filter({ hasText: "[OʻZGARTIRILGAN EʼLON]" });
  await expect(edited).toHaveCount(1);
  // Students see that it was changed, and when.
  await expect(edited).toContainText(t.edited.replace("{date}", "").trim());

  await click(page, edited.getByRole("button", { name: t.delete }));
  await expect(dialog).toContainText(t.deleteTitle);
  await click(page, dialog.getByRole("button", { name: t.delete, exact: true }));
  await expect(dialog).toHaveCount(0);
  await expect(items).toHaveCount(1);
  await expect(other).toBeVisible();
});

test("the teacher's public page: an address, a photo, a text; shown only when asked", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const t = uz.teach.profile;
  const user = await teacher(page, "/teach/profile");
  const main = page.getByRole("main");
  const slug = `ustoz-${user.slice(8, 16)}`;
  const address = main.getByLabel(t.slug);
  const save = () => click(page, main.getByRole("button", { name: t.save, exact: true }));
  await expect(main.getByTestId("profile-address")).toHaveCount(0);

  // Refused before anything is sent, and by the API when somebody has the address.
  await address.fill("A!");
  await save();
  await expect(main.getByText(t.slugBad)).toBeVisible();
  await address.fill(SEED_TEACHER);
  await save();
  await expect(main.getByText(t.slugTaken)).toBeVisible();

  await address.fill(slug);
  await main.getByTestId("profile-photo-file").setInputFiles({
    name: "men.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(main.getByText(t.photoUploaded)).toBeVisible();
  await main.getByLabel(/Oʻzbekcha/).fill("[MEN HAQIMDA]\n[2-QATOR]");
  await save();
  await expect(main.getByText(t.saved)).toBeVisible();
  // Saved, but not shown: the page is opt-in.
  await expect(main.getByTestId("profile-address")).toContainText(`/teachers/${slug}`);
  await expect(main.getByTestId("profile-address")).toContainText(t.notShown);
  expect((await page.request.get(localized(`/teachers/${slug}`))).status()).toBe(404);

  await main.getByLabel(t.public).check();
  await save();
  await expect(
    main.getByTestId("profile-address").getByRole("link", { name: t.view }),
  ).toBeVisible();
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // The public page, signed out or not: the name, the photo, the text, courses, live lessons.
  const shown = await page.goto(localized(`/teachers/${slug}`));
  expect(shown?.status()).toBe(200);
  const name = page.getByRole("heading", { level: 1 });
  await expect(name).toContainText("teacher");
  await expect(page.getByTestId("teacher-bio")).toHaveText(/\[MEN HAQIMDA\]\s*\[2-QATOR\]/);
  await expect(page.getByTestId("bio-fallback")).toHaveCount(0);
  await expect(page.getByRole("main").locator("img")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Pod Security Standards" })).toBeVisible();
  await expect(page.getByText("Sinf darsi (BigBlueButton)")).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  await expectAccessible(page, 1440);

  // In a language the teacher did not write in: the Uzbek text, marked, with a notice.
  await page.goto(localized(`/teachers/${slug}`, "ru"));
  await expect(page.getByTestId("bio-fallback")).toHaveText(WEB.ru.teacherPage.fallback);
  await expect(page.getByTestId("teacher-bio")).toHaveAttribute("lang", "uz");

  // An administrator takes it down: gone for everyone, and the teacher is told.
  await teachControl(page, user, { action: "hide", hidden: true });
  expect((await page.goto(localized(`/teachers/${slug}`)))?.status()).toBe(404);
  await page.goto(localized("/teach/profile"));
  await expect(page.getByTestId("profile-hidden")).toContainText(t.hidden.title);
  await expect(page.getByTestId("profile-address")).toContainText(t.notShown);
  await expectAccessible(page, 1440);
  errors.expectNone();
});

/** A PNG of `bytes` bytes: the 1×1 picture, then padding the decoder never reads. */
const pngOf = (bytes: number) => Buffer.concat([PNG, Buffer.alloc(bytes - PNG.length)]);
const MIB = 1024 * 1024;

test("a photo between 1 and 2 MiB is taken; a larger one is refused in plain words", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const t = uz.teach.profile;
  await teacher(page, "/teach/profile");
  const main = page.getByRole("main");
  const file = main.getByTestId("profile-photo-file");

  // Over the API's limit: said at the field, and nothing is sent.
  await file.setInputFiles({
    name: "katta.png",
    mimeType: "image/png",
    buffer: pngOf(2 * MIB + 1),
  });
  await expect(main.getByText(t.photoTooLarge)).toBeVisible();
  await expect(main.getByText(t.photoUploaded)).toHaveCount(0);

  // Under it, but over the 1 MB a Server Action takes unless the app says otherwise.
  await file.setInputFiles({ name: "men.png", mimeType: "image/png", buffer: pngOf(1.5 * MIB) });
  await expect(main.getByText(t.photoUploaded)).toBeVisible();
  await expect(main.getByText(t.photoTooLarge)).toHaveCount(0);
  await expect(main.getByRole("img", { name: t.photoCurrent })).toBeVisible();
  errors.expectNone();
});

test("progress by course: with assignments from two courses there is a selector", async ({
  page,
}) => {
  const t = uz.classes;
  await teacher(page, CLASS);
  const main = page.getByRole("main");
  const progress = main.locator("#progress");
  const table = (title: string) =>
    progress.getByRole("table", { name: fill(t.progressByLesson.lessonsOf, { title }) });
  // One course so far: nothing to choose from.
  await expect(progress.getByRole("button", { name: t.progressByLesson.show })).toHaveCount(0);

  const form = main.locator("form", {
    has: page.getByRole("button", { name: t.assign.submit, exact: true }),
  });
  // A choice made before React hydrates the form is lost.
  await middleOf(field(form, t.assign.kind));
  await field(form, t.assign.kind).selectOption("course");
  await field(form, t.assign.course).selectOption({ label: "NetworkPolicy amalda" });
  await click(page, form.getByRole("button", { name: t.assign.submit, exact: true }));
  await expect(page.getByText(t.assign.sent, { exact: true }).first()).toBeVisible();

  await expect(table("Pod Security Standards")).toBeVisible();
  await expect(table("NetworkPolicy amalda").getByRole("row")).toHaveCount(3);
  const course = field(progress, t.progressByLesson.course);
  await expect(course.getByRole("option")).toHaveText([
    t.progressByLesson.allCourses,
    "Pod Security Standards",
    "NetworkPolicy amalda",
  ]);
  await course.selectOption({ label: "NetworkPolicy amalda" });
  await click(page, progress.getByRole("button", { name: t.progressByLesson.show, exact: true }));
  await page.waitForURL((url) => url.searchParams.get("course") === id(0x103));
  await expect(table("NetworkPolicy amalda")).toBeVisible();
  await expect(table("Pod Security Standards")).toHaveCount(0);
  await expect(course).toHaveValue(id(0x103));
  await expectAccessible(page, 1440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);

  // And back to everything.
  await course.selectOption({ label: t.progressByLesson.allCourses });
  await click(page, progress.getByRole("button", { name: t.progressByLesson.show, exact: true }));
  await expect(table("Pod Security Standards")).toBeVisible();
  await expect(table("NetworkPolicy amalda")).toBeVisible();
});

test("a page that is not public is not found; the seeded one is", async ({ page }) => {
  expect((await page.goto(localized("/teachers/hech-kim-yoq")))?.status()).toBe(404);
  expect((await page.goto(localized(`/teachers/${SEED_TEACHER}`)))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("[ISM FAMILIYA]");
  // No photo: the initials stand in, and nothing is announced twice.
  await expect(page.getByRole("main").locator("img")).toHaveCount(0);
});

test("the administrator's switch on a teacher's account", async ({ browser }) => {
  const t = adminUz.user.teacherPage;
  const page = await browser.newPage({ baseURL: ADMIN_URL });
  // In the admin fixture, user 1 holds the teacher role and user 2 does not.
  await signIn(page, { app: "admin", to: `/users/${id(0x7001)}` });
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: t.title })).toBeVisible();
  await click(page, main.getByRole("button", { name: t.hide, exact: true }));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expectAccessible(page, 1440);
  await click(page, dialog.getByRole("button", { name: t.hide, exact: true }));
  await expect(page.getByText(t.hidden, { exact: true }).first()).toBeVisible();
  await click(page, main.getByRole("button", { name: t.show, exact: true }));
  await expect(page.getByText(t.shown, { exact: true }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, 390);

  await page.goto(`/users/${id(0x7002)}`);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main").getByRole("heading", { name: t.title })).toHaveCount(0);
  await page.close();
});

import { locales } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { LESSON } from "../api/live.ts";
import { ADMIN_URL } from "./env.ts";
import {
  click,
  expectAccessible,
  fakeChat,
  liveControl,
  localized,
  signIn,
  watchErrors,
} from "./helpers.ts";

/**
 * What a lesson's YouTube video becomes after the lesson (step 22, 1.5): the teacher sees which
 * choice applies, why and what it means, when planning and in the studio, before and after the
 * end; "Hide on YouTube"; the refused stream key; what a student sees; the administrator's
 * setting, dialog and list of failures.
 */
const WEB = { uz: webUz, ru: webRu, en: webEn };
const STUDIO = `/live/${LESSON.mineYoutube}/studio`;
const uz = webUz.liveVideo;

const card = (page: Page, title = uz.title) => page.getByRole("region", { name: title });
const inherit = (value: string, of = uz) => of.option.inherit.replace("{value}", value);

for (const locale of locales) {
  test(`studio ${locale}: which choice applies, why, and what it means`, async ({ page }) => {
    const errors = watchErrors(page);
    const t = WEB[locale].liveVideo;
    await fakeChat(page, { state: "scheduled" });
    await signIn(page, { to: STUDIO, locale, role: "teacher" });
    const video = card(page, t.title);
    await expect(video.getByText(t.privacy.unlisted, { exact: true }).first()).toBeVisible();
    await expect(video.getByText(t.during)).toBeVisible();
    const after = video.getByLabel(t.after);
    // Nothing chosen: the platform's setting, which is private.
    await expect(after.locator("option:checked")).toHaveText(inherit(t.privacy.private, t));
    await expect(video).toContainText(t.source.default);
    await expect(video).toContainText(t.meaning.private);
    await expect(video.getByRole("button", { name: t.save })).toBeDisabled();
    // Nothing to hide before the lesson.
    await expect(video.getByRole("button", { name: t.hide })).toHaveCount(0);

    // The meaning follows the choice before it is saved.
    await after.selectOption("unlisted");
    await expect(video).toContainText(t.meaning.unlisted);
    await expect(video).toContainText(t.source.lesson);
    await click(page, video.getByRole("button", { name: t.save }));
    await expect(video.getByRole("button", { name: t.save })).toBeDisabled();
    await page.reload();
    await expect(after).toHaveValue("unlisted");
    await expect(video).toContainText(t.meaning.unlisted);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expectAccessible(page, width);
    }
    errors.expectNone();
  });
}

test("planning: the choice is only for YouTube, says what it means, and is kept", async ({
  page,
}) => {
  await signIn(page, { to: "/live", role: "teacher" });
  const form = page.getByRole("region", { name: webUz.live.schedule.heading });
  const after = form.getByLabel(uz.after);
  await expect(after.locator("option:checked")).toHaveText(inherit(uz.privacy.private));
  await expect(form).toContainText(uz.meaning.private);
  await form.getByLabel(webUz.live.schedule.provider).selectOption("bbb");
  await expect(after).toHaveCount(0);
  await form.getByLabel(webUz.live.schedule.provider).selectOption("youtube");
  await after.selectOption("unlisted");
  await expect(form).toContainText(uz.meaning.unlisted);
  await expect(form).toContainText(uz.source.lesson);
  await form.getByLabel(webUz.live.schedule.title).fill("Yozuvi ochiq dars");
  await form.getByLabel(webUz.live.schedule.startsAt).fill("2027-01-20T18:00");
  const sent = page.waitForResponse((answer) => answer.request().method() === "POST");
  await click(page, form.getByRole("button", { name: webUz.live.schedule.submit }));
  await sent;
  await expect(page.getByText(webUz.live.schedule.done, { exact: true }).first()).toBeVisible();
  // The next lesson starts from the setting again.
  await expect(after).toHaveValue("");

  await page.goto(localized("/live"));
  const link = page.getByRole("link", { name: "Yozuvi ochiq dars" }).first();
  const href = await link.getAttribute("href");
  await fakeChat(page, { state: "scheduled" });
  await page.goto(`${href}/studio`);
  await expect(card(page).getByLabel(uz.after)).toHaveValue("unlisted");
  // The video is made with the lesson's first key, or when it goes on air.
  await expect(card(page)).toContainText(uz.privacy.none);
});

test("after the lesson: private by default, shared by a later choice, hidden again", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const chat = await fakeChat(page, { state: "scheduled" });
  await signIn(page, { to: STUDIO, role: "teacher" });
  await click(page, page.getByRole("button", { name: webUz.studio.start }));
  await expect(page.getByText(webUz.studio.status.live, { exact: true })).toBeVisible();
  await click(page, page.getByRole("button", { name: webUz.studio.end }));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(webUz.studio.endTextHidden);
  await click(page, dialog.getByRole("button", { name: webUz.studio.end }));
  await expect(page.getByText(webUz.studio.status.over, { exact: true })).toBeVisible();

  // The worker makes the change: the studio looks again by itself.
  const video = card(page);
  await expect(video.getByRole("status")).toHaveText(uz.change.pending);
  await expect(video.getByText(uz.privacy.private, { exact: true }).first()).toBeVisible({
    timeout: 15_000,
  });
  await expect(video.getByRole("status")).toHaveCount(0);
  await expect(video.getByRole("button", { name: uz.hide })).toHaveCount(0);

  // A student is told that there is no recording, not that it is being prepared.
  chat.server.state = "ended";
  await page.goto(localized(`/live/${LESSON.mineYoutube}`));
  await expect(page.getByText(webUz.live.room.noRecording)).toBeVisible();
  await expect(page.getByText(/tayyorlanmoqda/)).toHaveCount(0);

  await page.goto(localized(STUDIO));
  await video.getByLabel(uz.after).selectOption("unlisted");
  await click(page, video.getByRole("button", { name: uz.save }));
  await expect(video.getByRole("button", { name: uz.hide })).toBeVisible();
  chat.server.state = "recording_ready";
  await page.goto(localized(`/live/${LESSON.mineYoutube}`));
  await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/abcDEF12345"]')).toBeVisible();

  await page.goto(localized(STUDIO));
  await click(page, video.getByRole("button", { name: uz.hide }));
  await expect(dialog).toContainText(uz.hideText);
  await click(page, dialog.getByRole("button", { name: uz.hide }));
  await expect(dialog).toHaveCount(0);
  // Hiding is the lesson's own choice from now on.
  await expect(video.getByLabel(uz.after)).toHaveValue("private");
  await expect(video).toContainText(uz.source.lesson);
  chat.server.state = "ended";
  await page.goto(localized(`/live/${LESSON.mineYoutube}`));
  await expect(page.getByText(webUz.live.room.noRecording)).toBeVisible();
  errors.expectNone();
});

test("hiding on air warns first and needs a second yes", async ({ page }) => {
  await fakeChat(page, { state: "scheduled" });
  await signIn(page, { to: STUDIO, role: "teacher" });
  await click(page, page.getByRole("button", { name: webUz.studio.start }));
  const video = card(page);
  await click(page, video.getByRole("button", { name: uz.hide }));
  const dialog = page.getByRole("dialog");
  await click(page, dialog.getByRole("button", { name: uz.hide }));
  await expect(dialog.getByRole("alert")).toContainText("Dars hozir efirda.");
  // Second thoughts: nothing happened.
  await click(page, dialog.getByRole("button", { name: uz.cancel }));
  await expect(video.getByText(uz.privacy.unlisted, { exact: true }).first()).toBeVisible();
  await click(page, video.getByRole("button", { name: uz.hide }));
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await click(page, dialog.getByRole("button", { name: uz.hide }));
  await click(page, dialog.getByRole("button", { name: uz.hideAnyway }));
  await expect(dialog).toHaveCount(0);
  await expect(video.getByRole("button", { name: uz.hide })).toHaveCount(0);
  await expect(page.getByText(webUz.studio.status.live, { exact: true })).toBeVisible();
});

test("the key of a public video is refused with its reason, and one press puts it right", async ({
  page,
}) => {
  await fakeChat(page, { state: "scheduled" });
  const user = await signIn(page, { to: STUDIO, role: "teacher" });
  await liveControl(page, user, { lesson: LESSON.mineYoutube, privacy: "public" });
  await page.reload();
  await expect(card(page)).toContainText(uz.privacy.public);
  await expect(card(page)).toContainText(uz.publicText);
  await click(page, page.getByRole("button", { name: webUz.studio.ingest.show }));
  const ingest = page.getByRole("region", { name: webUz.studio.ingest.title });
  await expect(ingest.getByRole("alert")).toContainText("«havola orqali» holatida emas");
  await expect(page.getByTestId("stream-key")).not.toContainText("sk_test");
  await click(page, ingest.getByRole("button", { name: webUz.studio.ingest.repair }));
  await expect(page.getByTestId("stream-key")).toContainText("sk_test_");
  await expect(ingest.getByRole("alert")).toHaveCount(0);
  await expect(card(page)).not.toContainText(uz.privacy.public);
});

test("when YouTube does not answer the studio says so", async ({ page }) => {
  await fakeChat(page, { state: "scheduled" });
  const user = await signIn(page, { to: STUDIO, role: "teacher" });
  await click(page, page.getByRole("button", { name: webUz.studio.start }));
  await expect(page.getByText(webUz.studio.status.live, { exact: true })).toBeVisible();
  await click(page, page.getByRole("button", { name: webUz.studio.end }));
  await click(page, page.getByRole("dialog").getByRole("button", { name: webUz.studio.end }));
  await expect(page.getByText(webUz.studio.status.over, { exact: true })).toBeVisible();
  await liveControl(page, user, { down: true });
  await page.reload();
  const video = card(page);
  await expect(video).toContainText(uz.privacy.unknown);
  await click(page, video.getByRole("button", { name: uz.hide }));
  await click(page, page.getByRole("dialog").getByRole("button", { name: uz.hide }));
  await expect(video.getByRole("status")).toContainText("Keyingi urinish");
});

test("a student sees no video controls and no recording of a private lesson", async ({ page }) => {
  await fakeChat(page);
  await signIn(page, { to: `/live/${LESSON.hidden}` });
  await expect(page.getByText(webUz.live.room.noRecording)).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: uz.hide })).toHaveCount(0);
});

test.describe("admin", () => {
  test.use({ baseURL: ADMIN_URL });
  const t = adminUz.live;
  const video = adminUz.liveVideo;
  const row = (page: Page, title: string) => page.getByRole("row").filter({ hasText: title });

  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: "NEXT_LOCALE", value: "uz", url: ADMIN_URL }]);
  });

  test("the setting changes lessons without a choice of their own", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { app: "admin", to: "/live" });
    const mine = row(page, "Efir studiyasi sinovi (YouTube)");
    const own = row(page, "RBAC: rollar va ruxsatlar");
    await expect(mine).toContainText(t.videoDefault.replace("{value}", video.privacy.private));
    await expect(own).toContainText(t.videoOwn.replace("{value}", video.privacy.unlisted));
    // A BigBlueButton lesson has no such choice.
    const bbb = row(page, "Sinf darsi (BigBlueButton)");
    await expect(bbb.getByRole("button", { name: t.video, exact: true })).toHaveCount(0);

    const settings = page.getByRole("region", { name: t.videoSettings.title });
    await expect(settings).toContainText(video.meaning.private);
    await settings.getByLabel(video.after).selectOption("unlisted");
    await expect(settings).toContainText(video.meaning.unlisted);
    await click(page, settings.getByRole("button", { name: video.save }));
    await expect(mine).toContainText(t.videoDefault.replace("{value}", video.privacy.unlisted));
    await page.reload();
    await expect(settings.getByLabel(video.after)).toHaveValue("unlisted");
    errors.expectNone();
  });

  test("one lesson: its privacy, its choice, hiding it", async ({ page }) => {
    const errors = watchErrors(page);
    // As wide as the table is narrower than its buttons need, but wide enough not to look so.
    await page.setViewportSize({ width: 1520, height: 900 });
    await signIn(page, { app: "admin", to: "/live" });
    const lesson = row(page, "RBAC: rollar va ruxsatlar");
    await click(page, lesson.getByRole("button", { name: t.video, exact: true }));
    const dialog = page.getByRole("dialog", { name: t.manageVideo });
    await expect(dialog.getByLabel(video.after)).toHaveValue("unlisted");
    await click(page, dialog.getByRole("button", { name: video.hide }));
    const ask = page.getByRole("dialog", { name: video.hideTitle });
    await click(page, ask.getByRole("button", { name: video.hide }));
    await expect(ask).toHaveCount(0);
    await expect(dialog.getByLabel(video.after)).toHaveValue("private");
    await expect(dialog.getByRole("button", { name: video.hide })).toHaveCount(0);
    await dialog.getByLabel(video.after).selectOption("unlisted");
    await click(page, dialog.getByRole("button", { name: video.save }));
    await expect(dialog.getByRole("button", { name: video.hide })).toBeVisible();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expectAccessible(page, width);
    }
    await page.keyboard.press("Escape");
    await expect(lesson).toContainText(t.state.recording_ready);
    errors.expectNone();
  });

  test("a video that YouTube did not change is listed with its reason and tried again", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const user = await signIn(page, { app: "admin", to: "/live" });
    const problems = page.getByRole("region", { name: t.videoProblems.title });
    await expect(problems.getByRole("listitem")).toHaveCount(1);
    await expect(problems).toContainText("Ingress va TLS: HTTPS sozlash");
    await expect(problems).toContainText(t.videoProblems.gaveUp);
    await expect(problems).toContainText(t.videoProblems.problem.refused);
    await expect(problems).toContainText("quotaExceeded");
    // YouTube is away: it stays, with the time of the next attempt.
    await liveControl(page, user, { down: true });
    await click(page, problems.getByRole("button", { name: t.videoProblems.retry }));
    await expect(problems).toContainText(t.videoProblems.trying);
    await expect(problems).toContainText("Keyingi urinish");
    await liveControl(page, user, { down: false });
    await click(page, problems.getByRole("button", { name: t.videoProblems.retry }));
    await expect(problems).toHaveCount(0);
    errors.expectNone();
  });

  test("planning in the admin app: the choice goes with the lesson", async ({ page }) => {
    await signIn(page, { app: "admin", to: "/live" });
    await click(page, page.getByRole("button", { name: t.schedule.open }));
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(t.schedule.name).fill("Ochiq yozuvli dars");
    await dialog.getByLabel(t.schedule.startsAt).fill("2027-02-01T18:00");
    await expect(dialog).toContainText(video.meaning.private);
    await dialog.getByLabel(t.schedule.provider).selectOption("bbb");
    await expect(dialog.getByLabel(video.after)).toHaveCount(0);
    await dialog.getByLabel(t.schedule.provider).selectOption("youtube");
    await dialog.getByLabel(video.after).selectOption("unlisted");
    await expect(dialog).toContainText(video.meaning.unlisted);
    await click(page, dialog.getByRole("radio").first());
    await click(page, dialog.getByRole("button", { name: t.schedule.submit }));
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(row(page, "Ochiq yozuvli dars")).toContainText(
      t.videoOwn.replace("{value}", video.privacy.unlisted),
    );
  });
});

import { LOCALE_COOKIE, locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Locator, type Page } from "@playwright/test";
import adminEn from "../../apps/admin/messages/en.json" with { type: "json" };
import adminRu from "../../apps/admin/messages/ru.json" with { type: "json" };
import adminUz from "../../apps/admin/messages/uz.json" with { type: "json" };
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { CHALLENGE, EVENT } from "../api/ctf.ts";
import { id } from "../api/http.ts";
import { ADMIN_URL, WEB_URL } from "./env.ts";
import { click, setProfileLocale, signIn, watchErrors } from "./helpers.ts";

/**
 * The CTF section of the admin app (step 20): challenges with their texts in three languages,
 * the write-only flag, hints, files and YAML; events with their challenges, publishing and the
 * monitor, against the fixture API (api/ctf.ts). The fixture keeps every signed-in person their
 * own copy, so a test signs the same new administrator in to both apps: the event that person
 * publishes in the admin app is the one the web app then shows them.
 */

const ADMIN = { uz: adminUz, ru: adminRu, en: adminEn };
const WEB = { uz: webUz, ru: webRu, en: webEn };
const MIB = 1024 * 1024;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** The seeded events' ids (api/ctf.ts: the nth event is 0xc7e0 + n). */
const FROZEN_EVENT = id(0xc7e2);
const INVITE_EVENT = id(0xc7e4);

/** A message with its `{arguments}` filled in. */
const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
/** The text of a message before its first `{argument}`. */
const start = (message: string) => message.split("{")[0] ?? message;

/** A field by the start of its label (a hint or an error may follow it). */
const field = (within: Locator, label: string) =>
  within.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));

/** "2026-12-23T14:05" in Tashkent time (UTC+5), `minutes` from now. */
const tashkent = (minutes: number) =>
  new Date(Date.now() + (minutes + 5 * 60) * 60_000).toISOString().slice(0, 16);

/** A new administrator in the admin app, with the interface in `ui`. */
async function signInAdmin(page: Page, ui: Locale, to: string) {
  const user = await signIn(page, { app: "admin", to: "/ctf/events" });
  await setProfileLocale(page, user, ui);
  await page.context().addCookies([{ name: LOCALE_COOKIE, value: ui, url: ADMIN_URL }]);
  await page.goto(to);
  await expect(page.locator("html")).toHaveAttribute("lang", ui);
  return user;
}

/** Clicks and waits for the Server Action's answer (a POST to the page). */
async function act(page: Page, target: Locator) {
  const answered = page.waitForResponse((response) => response.request().method() === "POST");
  await click(page, target);
  await answered;
}

for (const ui of locales) {
  test(`${ui}: a challenge and an event are made, published and solved`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await signInAdmin(page, ui, "/ctf/challenges");
    const t = ADMIN[ui].ctf;
    const main = page.getByRole("main");
    const button = (name: string) => main.getByRole("button", { name, exact: true });
    const FLAG = `KUBESEC{e2e-${ui}-flag}`;
    const slug = `e2e-${ui}`;

    // The sidebar's entry and the list.
    await expect(page.getByRole("link", { name: ADMIN[ui].nav.ctf, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.challenges.title);
    await expect(main.getByRole("row")).toHaveCount(5);
    await click(page, main.getByRole("link", { name: t.challenges.add, exact: true }));
    await expect(page).toHaveURL("/ctf/challenges/new");

    // A new challenge: the Uzbek title and the shared settings.
    await main.locator('input[name="title"]').fill("E2E topshiriq uz");
    await main.locator('input[name="slug"]').fill(slug);
    await main.locator('[name="scoring"]').selectOption("dynamic");
    await main.locator('input[name="points"]').fill("400");
    await main.locator('input[name="minPoints"]').fill("100");
    await main.locator('input[name="decay"]').fill("10");
    await expect(main.getByTestId("ctf-curve")).toContainText("400");
    await click(page, button(t.challenge.create));
    await page.waitForURL(new RegExp(`/ctf/challenges/${UUID}$`));
    const challenge = new URL(page.url()).pathname;
    const challengeId = challenge.split("/").pop() ?? "";
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E topshiriq uz");

    // Russian and English are marked as missing until they have a title.
    const missing = main.getByTestId("missing-language");
    await expect(missing).toHaveCount(2);
    const write = async (language: Locale) => {
      await click(page, main.locator(`[data-language="${language}"]`).first());
      await main
        .locator(`input[lang="${language}"]:visible`)
        .first()
        .fill(`E2E задание ${language}`);
      await main
        .locator(`textarea[lang="${language}"]:visible`)
        .first()
        .fill(`[MATN] ${language}\n\n- **bir**\n- \`kubectl get pods\``);
      await act(page, button(t.challenge.saveTexts));
    };
    await write("ru");
    await page.reload();
    await expect(missing).toHaveCount(1);

    // The learner's view: Russian has its text, English falls back to Uzbek and says so.
    await page.goto(`${challenge}?preview=ru`);
    const preview = main.getByTestId("challenge-preview");
    await expect(preview).toContainText("E2E задание ru");
    await expect(preview.locator("code")).toHaveText("kubectl get pods");
    await page.goto(`${challenge}?preview=en`);
    await expect(preview).toContainText("E2E topshiriq uz");
    await expect(preview).toContainText(start(t.challenge.preview.fallback));
    await page.goto(challenge);
    await write("en");
    await page.reload();
    await expect(missing).toHaveCount(0);

    // Without a flag it cannot be published.
    const flagState = main.getByTestId("flag-state");
    const status = main.getByTestId("challenge-status");
    await expect(flagState).toHaveText(t.flag.unset);
    await act(page, button(t.challenge.moves.published));
    await expect(main).toContainText("ctf-flag-missing");
    await expect(status).toHaveText(t.statuses.draft);

    // The flag is written and never shown again: not in the field, not in the page.
    const value = field(main, t.flag.value);
    await value.fill(FLAG);
    await act(page, button(t.flag.save));
    await expect(flagState).toHaveText(t.flag.set);
    await expect(value).toHaveValue("");
    expect(await page.content()).not.toContain(FLAG);
    await page.reload();
    await expect(flagState).toHaveText(t.flag.set);
    expect(await page.content()).not.toContain(FLAG);

    // A hint.
    await click(page, button(t.hints.add));
    await field(main, t.hints.body).locator("visible=true").first().fill("[MATN] yordam");
    await field(main, t.hints.cost).first().fill("25");
    await act(page, button(t.hints.save));

    // Files go through the app's own route: a small one arrives, a large one is refused here.
    const files = main.locator("[data-attachment]");
    const input = main.locator('input[type="file"]');
    await input.setInputFiles({
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("[MATN]\n"),
    });
    await expect(main.locator('[data-attachment="note.txt"]')).toBeVisible();
    await input.setInputFiles({
      name: "big.bin",
      mimeType: "application/octet-stream",
      buffer: Buffer.alloc(20 * MIB + 1),
    });
    await expect(main.getByRole("alert")).toContainText(t.files.errors.tooLarge);
    await expect(files).toHaveCount(1);
    // A second file of the same name, and one the API gave up on (504).
    await input.setInputFiles({
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("x"),
    });
    await expect(main.getByRole("alert")).toContainText(t.files.errors.exists);
    await input.setInputFiles({
      name: "slow.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("x"),
    });
    await expect(main.getByRole("alert")).toContainText(t.files.errors.timeout);
    await expect(files).toHaveCount(1);

    // Published.
    await act(page, button(t.challenge.moves.published));
    await expect(status).toHaveText(t.statuses.published);

    // The export has the challenge and a hash, never the flag.
    await click(page, button(t.yaml.export));
    await expect(main).toContainText(`slug: ${slug}`);
    expect(await page.content()).not.toContain(FLAG);

    // A new event, with its times entered in Tashkent time.
    await page.goto("/ctf/events/new");
    const startsAt = tashkent(-60);
    const endsAt = tashkent(24 * 60);
    await main.locator('input[name="title"]').fill("E2E musobaqa uz");
    await main.locator('input[name="titleRu"]').fill("E2E соревнование ru");
    await main.locator('input[name="titleEn"]').fill("E2E competition en");
    await main.locator('input[name="slug"]').fill(slug);
    await main.locator('input[name="startsAt"]').fill(startsAt);
    await main.locator('input[name="endsAt"]').fill(endsAt);
    await expect(main).toContainText(t.event.zone);
    await click(page, button(t.event.create));
    await page.waitForURL(new RegExp(`/ctf/events/${UUID}$`));
    const event = new URL(page.url()).pathname;
    // The time comes back as it was typed (stored in UTC, shown in Tashkent time).
    await expect(main.locator('input[name="endsAt"]')).toHaveValue(endsAt);

    // An event without challenges is not published.
    const state = main.getByTestId("event-state");
    await expect(state).toHaveText(t.states.draft);
    await act(page, button(t.event.publish));
    await expect(main).toContainText("ctf-event-empty");
    await field(main, t.event.addChallenge).selectOption(challengeId);
    await click(page, button(t.event.add));
    await expect(main.locator(`[data-challenge="${slug}"]`)).toBeVisible();
    await act(page, button(t.event.saveChallenges));
    await act(page, button(t.event.publish));
    await expect(state).toHaveText(t.states.running);

    // The same person as a learner: the event in the page's language, joined and solved.
    const w = WEB[ui].ctfEvent;
    const titles = { uz: "E2E musobaqa uz", ru: "E2E соревнование ru", en: "E2E competition en" };
    const texts = { uz: "E2E topshiriq uz", ru: "E2E задание ru", en: "E2E задание en" };
    const competitions = `/${ui}/ctf/competitions`;
    await page.goto(`${WEB_URL}/${ui}/login?callbackUrl=${encodeURIComponent(competitions)}`);
    await page.waitForURL(`${WEB_URL}${competitions}`);
    await click(page, main.getByRole("link", { name: titles[ui], exact: true }).first());
    await expect(page).toHaveURL(`${WEB_URL}/${ui}/ctf/${slug}`);
    await click(page, button(w.join.submit));
    await click(page, main.locator(`[data-challenge="${challengeId}"]`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[ui]);
    await expect(main.getByRole("link", { name: "note.txt", exact: true })).toBeVisible();
    await main.getByLabel(new RegExp(`^${w.flag.label}`)).fill(FLAG);
    await act(page, button(w.flag.submit));
    await expect(main.getByRole("status").filter({ hasText: "+400" })).toContainText(
      w.flag.firstBlood,
    );

    // The monitor has the solve and the try, without what was typed.
    await page.goto(`${ADMIN_URL}${event}/monitor`);
    await expect(page.locator("body")).toContainText("E2E musobaqa uz");
    await expect(main).toContainText(t.monitor.correct);
    await expect(
      main.getByRole("row").filter({ hasText: "E2E topshiriq uz" }).first(),
    ).toBeVisible();
    expect(await page.content()).not.toContain(FLAG);
    // The two refused uploads above are the only failed requests.
    expect(errors.errors.filter((error) => !/status of (409|504)/.test(error))).toEqual([]);
  });
}

test("the upload route takes 12 MiB, refuses over 20 MiB and other origins", async ({ page }) => {
  await signInAdmin(page, "uz", `/ctf/challenges/${CHALLENGE.web}`);
  const main = page.getByRole("main");
  const url = (name: string) => `/api/ctf/challenges/${CHALLENGE.web}/attachments?name=${name}`;
  const send = (to: string, bytes: number) =>
    page.evaluate(
      async ([address, size]) => {
        const answer = await fetch(address, {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: new Uint8Array(size),
        });
        return answer.status;
      },
      [to, bytes] as const,
    );

  // The whole file reaches the API (the fixture answers with the size it got).
  expect(await send(url("mid.bin"), 12 * MIB)).toBe(201);
  await page.reload();
  await expect(main.locator('[data-attachment="mid.bin"]')).toContainText(
    (12 * MIB).toLocaleString("uz").replace(/\D/g, "").slice(0, 2),
  );
  // Past the limit: refused from its declared length, before a byte is passed on.
  expect(await send(url("big.bin"), 20 * MIB + 1)).toBe(413);
  // Another site's page cannot post here with the administrator's cookie.
  const foreign = await page.request.post(url("evil.bin"), {
    headers: { origin: "https://example.test", "content-type": "application/octet-stream" },
    data: Buffer.from("x"),
  });
  expect(foreign.status()).toBe(403);
  await page.reload();
  await expect(main.locator("[data-attachment]")).toHaveCount(1);

  // A learner's session is not enough.
  const learner = await page.context().browser()?.newPage({ baseURL: ADMIN_URL });
  if (!learner) throw new Error("no browser");
  const refused = await learner.request.post(url("x.bin"), {
    headers: { origin: ADMIN_URL, "content-type": "application/octet-stream" },
    data: Buffer.from("x"),
  });
  expect([401, 403]).toContain(refused.status());
  await learner.close();
});

test("YAML: errors with their lines, then an import whose flag is not shown", async ({ page }) => {
  await signInAdmin(page, "en", "/ctf/challenges/import");
  const t = ADMIN.en.ctf;
  const main = page.getByRole("main");
  const source = main.locator("textarea");
  const FLAG = "KUBESEC{from-yaml}";
  await source.fill("slug: Bad Slug\n\tkind: static\n");
  await act(page, main.getByRole("button", { name: t.yaml.validate, exact: true }));
  const errors = main.getByRole("list", { name: t.yaml.errorsTitle, exact: true });
  await expect(errors.getByRole("listitem").first()).toContainText(
    fill(t.yaml.lineColumn, { line: 2, column: 1 }),
  );
  await source.fill(
    [
      "slug: from-yaml",
      "kind: static",
      "category: misc",
      "difficulty: easy",
      'title: "YAML [MATN]"',
      "scoring: static",
      "points: 150",
      "flag:",
      "  kind: static",
      `  value: "${FLAG}"`,
      "",
    ].join("\n"),
  );
  await act(page, main.getByRole("button", { name: t.yaml.validate, exact: true }));
  await expect(main).toContainText(t.yaml.valid);
  await click(page, main.getByRole("button", { name: t.yaml.import, exact: true }));
  await page.waitForURL(new RegExp(`/ctf/challenges/${UUID}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("YAML [MATN]");
  await expect(main.getByTestId("flag-state")).toHaveText(t.flag.set);
  await expect(main.getByTestId("challenge-status")).toHaveText(t.statuses.draft);
  expect(await page.content()).not.toContain(FLAG);
});

test("an invite code is shown once; an event that has not started goes back to draft", async ({
  page,
}) => {
  await signInAdmin(page, "ru", `/ctf/events/${INVITE_EVENT}`);
  const t = ADMIN.ru.ctf;
  const main = page.getByRole("main");
  const state = main.getByTestId("event-state");
  await expect(state).toHaveText(t.states.scheduled);
  await expect(main.getByTestId("invite-state")).toHaveText(t.event.invite.set);
  await expect(main.getByTestId("invite-code")).toHaveCount(0);
  await act(page, main.getByRole("button", { name: t.event.invite.replace, exact: true }));
  await expect(main.getByTestId("invite-code")).toHaveText(/^INV-[0-9A-F-]+$/);
  const code = await main.getByTestId("invite-code").innerText();
  await page.reload();
  await expect(main.getByTestId("invite-code")).toHaveCount(0);
  expect(await page.content()).not.toContain(code);

  await act(page, main.getByRole("button", { name: t.event.unpublish, exact: true }));
  await expect(state).toHaveText(t.states.draft);
  await act(page, main.getByRole("button", { name: t.event.publish, exact: true }));
  await expect(state).toHaveText(t.states.scheduled);
});

test("monitor: incidents, hiding a challenge, disqualifying and reinstating", async ({ page }) => {
  test.setTimeout(90_000);
  await signInAdmin(page, "en", "/ctf/events");
  const t = ADMIN.en.ctf;
  const main = page.getByRole("main");
  const named = (message: string, name: string) =>
    main.getByRole("button", { name: fill(message, { name }), exact: true });

  // The list leads to the monitor.
  await expect(main.getByRole("row")).toHaveCount(6);
  await click(
    page,
    main.getByRole("link", {
      name: fill(t.events.monitorName, { name: "Frozen CTF [MATN]" }),
      exact: true,
    }),
  );
  await expect(page).toHaveURL(`/ctf/events/${FROZEN_EVENT}/monitor`);
  await expect(main).toContainText(t.monitor.incidentKinds.shared_flag);
  await expect(main).toContainText(t.monitor.noSubmissions);

  // The full board is not frozen and has the administrators' columns.
  const board = main.getByRole("row").filter({ hasText: "[ISM] 1" }).last();
  await expect(board).toBeVisible();

  // Hiding a challenge takes it off the learners' board.
  await act(page, named(t.monitor.hideName, "Web-1 [MATN]"));
  await expect(named(t.monitor.showName, "Web-1 [MATN]")).toBeVisible();
  await expect(main).toContainText(t.monitor.hidden);

  // Disqualifying asks for a reason and shows it; reinstating takes it back.
  await click(page, named(t.monitor.disqualifyName, "[ISM] 1"));
  const dialog = page.getByRole("dialog");
  await dialog.locator('[name="answer"]').fill("[MATN] sabab");
  await act(page, dialog.getByRole("button", { name: t.monitor.disqualify, exact: true }));
  await expect(dialog).toHaveCount(0);
  await expect(main).toContainText(t.monitor.disqualified);
  await expect(main).toContainText("[MATN] sabab");
  await act(page, named(t.monitor.reinstateName, "[ISM] 1"));
  await expect(main).not.toContainText("[MATN] sabab");

  // Write-ups are allowed and stopped by hand.
  await act(page, main.getByRole("button", { name: t.monitor.openWriteups, exact: true }));
  await expect(
    main.getByRole("button", { name: t.monitor.closeWriteups, exact: true }),
  ).toBeVisible();

  // The learner (the same person) no longer has the hidden challenge.
  const frozen = `/en/ctf/${EVENT.frozen}`;
  await page.goto(`${WEB_URL}/en/login?callbackUrl=${encodeURIComponent(frozen)}`);
  await page.waitForURL(`${WEB_URL}${frozen}`);
  await expect(main.locator("[data-challenge]")).toHaveCount(2);
  await expect(main.locator(`[data-challenge="${CHALLENGE.web}"]`)).toHaveCount(0);
});

import { readFile } from "node:fs/promises";
import { locales, type Locale } from "@kubesec/i18n";
import { expect, test, type Page } from "@playwright/test";
import webEn from "../../apps/web/messages/en.json" with { type: "json" };
import webRu from "../../apps/web/messages/ru.json" with { type: "json" };
import webUz from "../../apps/web/messages/uz.json" with { type: "json" };
import { ATTACHMENT, CHALLENGE, EVENT, FLAGS, INVITE_CODE } from "../api/ctf.ts";
import { API_URL } from "./env.ts";
import { click, fakeTerminal, signIn, watchErrors } from "./helpers.ts";

/**
 * CTF events for learners (step 20): joining, the board, a challenge with its hints, files,
 * environment and flag form, and the scoreboard that follows the event's stream, against the
 * fixture API (api/ctf.ts). The fixture keeps every signed-in person their own copy of the
 * events, so tests do not meet; "other people" (a rival's solve, the freeze) come through
 * `/e2e/ctf`.
 */

const WEB = { uz: webUz, ru: webRu, en: webEn };

/** The text of a message before its first `{argument}`. */
const start = (message: string) => message.split("{")[0] ?? message;

/** Moves an event of `user` in the fixture as other people and time would. */
async function ctfControl(page: Page, user: string, body: Record<string, unknown>) {
  const answer = await page.request.post(`${API_URL}/e2e/ctf?user=${encodeURIComponent(user)}`, {
    data: body,
  });
  expect(answer.ok()).toBe(true);
  return (await answer.json()) as { state: string; flag: string | null; otherFlag: string | null };
}

const eventPath = (locale: Locale, slug: string) => `/${locale}/ctf/${slug}`;
const challengePath = (locale: Locale, slug: string, id: string) =>
  `${eventPath(locale, slug)}/challenges/${id}`;

/** The parts of the event and challenge pages the tests use, in the page's language. */
function parts(page: Page, locale: Locale) {
  const t = WEB[locale].ctfEvent;
  const main = page.getByRole("main");
  return {
    t,
    main,
    join: main.getByRole("button", { name: t.join.submit, exact: true }),
    cards: main.locator("[data-challenge]"),
    card: (id: string) => main.locator(`[data-challenge="${id}"]`),
    /** A row of the scoreboard by a text in it; `points` is its last cell. */
    row: (text: string) => main.getByRole("row").filter({ hasText: text }),
    points: (text: string) =>
      main.getByRole("row").filter({ hasText: text }).getByRole("cell").last(),
    frozen: main.getByTestId("ctf-frozen"),
    live: page.locator("[data-live]"),
    flag: main.getByLabel(new RegExp(`^${t.flag.label}`)),
    check: main.getByRole("button", { name: t.flag.submit, exact: true }),
    /**
     * Sends a flag and waits for the server's answer (a Server Action is a POST to the page), so
     * the next try is not typed while this one is still on its way.
     */
    async submit(flag: string) {
      await main.getByLabel(new RegExp(`^${t.flag.label}`)).fill(flag);
      const answered = page.waitForResponse((response) => response.request().method() === "POST");
      await click(page, main.getByRole("button", { name: t.flag.submit, exact: true }));
      await answered;
    },
  };
}

for (const locale of locales) {
  test(`${locale}: joins, sees a rival's solve arrive, solves a challenge`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    const user = await signIn(page, { to: "/ctf/competitions", locale });
    const { t, main, join, cards, card, row, points, live, flag, submit } = parts(page, locale);

    // The list has the real events, each with its state; the running one is the hero's.
    const suffix = locale === "uz" ? "" : ` ${locale}`;
    const title = `Running CTF [MATN]${suffix}`;
    const list = main.getByRole("list", { name: t.listLabel, exact: true });
    await expect(list.getByRole("article")).toHaveCount(5);
    await expect(list).toContainText(title);
    await expect(list).toContainText(`Finished CTF [MATN]${suffix}`);
    await click(page, list.getByRole("link", { name: title }).first());
    await expect(page).toHaveURL(eventPath(locale, EVENT.running));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.locator("#ctf-event-title + *")).toHaveText(t.states.running);
    await expect(page.getByText(t.times.zone).first()).toBeVisible();

    // Before joining: the board of an open event can be watched, its challenges cannot.
    await expect(cards).toHaveCount(0);
    await expect(main).toContainText(t.joinToSee);
    await expect(row("[ISM] 1")).toBeVisible();
    await click(page, join);
    await expect(cards).toHaveCount(3);
    await expect(join).toHaveCount(0);
    await expect(points(t.board.you)).toHaveText("0");
    await expect(points("[ISM] 1")).toHaveText("100");
    await expect(live).toHaveAttribute("data-live", "live");

    // Somebody else solves a challenge: the board changes, the page is not loaded again.
    await page.evaluate(() => Object.assign(window, { stayed: true }));
    await ctfControl(page, user, { event: EVENT.running, rivalSolves: CHALLENGE.crypto });
    await expect(points("[ISM] 1")).toHaveText("400");
    expect(await page.evaluate(() => "stayed" in window)).toBe(true);

    // The challenge, in the page's language when it has that text.
    await click(page, card(CHALLENGE.web));
    await expect(page).toHaveURL(challengePath(locale, EVENT.running, CHALLENGE.web));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Web-1 [MATN]${suffix}`);
    await expect(main).toContainText(`[MATN] ${locale}`);
    if (locale === "uz") await expect(main.locator("code")).toHaveText("kubectl get pods");

    // A wrong flag: one neutral sentence, the same for a near miss and for anything else.
    for (const wrong of [FLAGS.web.replace("one", "onf"), "KUBESEC{far-away}"]) {
      await submit(wrong);
      await expect(main.getByText(t.flag.wrong, { exact: true })).toBeVisible();
      await expect(flag).toHaveValue("");
      expect(await page.content()).not.toContain(wrong);
    }

    // The right one.
    await submit(FLAGS.web);
    await expect(main.getByRole("status").filter({ hasText: "+100" })).toContainText(
      start(t.flag.correctPoints),
    );
    await expect(flag).toHaveCount(0);
    expect(await page.content()).not.toContain(FLAGS.web);

    // Back on the event: the card is solved and the board has the points.
    await click(page, page.getByRole("link", { name: title, exact: true }));
    await expect(card(CHALLENGE.web)).toHaveAttribute("data-solved", "true");
    await expect(points(t.board.you)).toHaveText("100");
    errors.expectNone();
  });

  test(`${locale}: the sixth try within a minute is told to wait`, async ({ page }) => {
    await signIn(page, { to: `/ctf/${EVENT.frozen}/challenges/${CHALLENGE.crypto}`, locale });
    const { t, main, check, submit } = parts(page, locale);
    for (let n = 0; n < 5; n += 1) {
      await submit(`KUBESEC{try-${n}}`);
      await expect(main.getByText(t.flag.wrong, { exact: true })).toBeVisible();
    }
    await submit("KUBESEC{try-6}");
    const [before, after = ""] = t.flag.rateLimited.split(/\{n,.*\}\}/);
    const wait = main.getByText(start(before ?? ""));
    await expect(wait).toBeVisible();
    await expect(wait).toContainText(/\d+/);
    if (after) await expect(wait).toContainText(after);
    await expect(main.getByText(t.flag.wrong, { exact: true })).toHaveCount(0);
    await expect(check).toBeDisabled();
  });
}

test("a frozen board stands still while flags are still taken", async ({ page }) => {
  await signIn(page, { to: `/ctf/${EVENT.frozen}` });
  const { t, main, frozen, card, points, submit } = parts(page, "uz");
  await expect(page.locator("#ctf-event-title + *")).toHaveText(t.states.frozen);
  await expect(frozen).toContainText(start(t.board.frozenAt));
  await expect(points(t.board.you)).toHaveText("0");

  await click(page, card(CHALLENGE.web));
  await submit(FLAGS.web);
  await expect(main.getByRole("status").filter({ hasText: "+100" })).toBeVisible();
  await page.goto(eventPath("uz", EVENT.frozen));
  // Solved for the learner, and not on the board, which shows the moment of the freeze.
  await expect(card(CHALLENGE.web)).toHaveAttribute("data-solved", "true");
  await expect(points(t.board.you)).toHaveText("0");
  await expect(frozen).toBeVisible();
});

test("the freeze arrives without a reload", async ({ page }) => {
  const user = await signIn(page, { to: `/ctf/${EVENT.running}`, locale: "ru" });
  const { t, frozen, live } = parts(page, "ru");
  await expect(live).toHaveAttribute("data-live", "live");
  await expect(frozen).toHaveCount(0);
  await page.evaluate(() => Object.assign(window, { stayed: true }));
  await ctfControl(page, user, { event: EVENT.running, freeze: true });
  await expect(frozen).toBeVisible();
  await expect(page.locator("#ctf-event-title + *")).toHaveText(t.states.frozen);
  expect(await page.evaluate(() => "stayed" in window)).toBe(true);
});

test("hints are opened explicitly, a paid one after a second question", async ({ page }) => {
  await signIn(page, { to: `/ctf/${EVENT.frozen}/challenges/${CHALLENGE.crypto}`, locale: "en" });
  const { t, main } = parts(page, "en");
  const hints = main.getByRole("list", { name: t.hints.title, exact: true }).getByRole("listitem");
  await expect(hints).toHaveCount(3);
  await expect(main).not.toContainText("[MATN] 1");

  await click(page, hints.nth(0).getByRole("button", { name: t.hints.openFree, exact: true }));
  await expect(hints.nth(0)).toContainText("[MATN] 1");

  // The page reads again after a hint is taken; the next button waits for that.
  await expect(hints.nth(1).getByRole("button", { name: /50/ })).toBeEnabled();
  await click(page, hints.nth(1).getByRole("button", { name: /50/ }));
  await expect(hints.nth(1)).toContainText(start(t.hints.confirm.split("}}")[1] ?? ""));
  await expect(hints.nth(1)).not.toContainText("[MATN] 2");
  await click(page, hints.nth(1).getByRole("button", { name: t.hints.confirmYes, exact: true }));
  await expect(hints.nth(1)).toContainText("[MATN] 2");

  // The third has a time that has not come: no button.
  await expect(hints.nth(2)).toContainText(start(t.hints.availableAt));
  await expect(hints.nth(2).getByRole("button")).toHaveCount(0);

  // Both stay open after a reload.
  await page.reload();
  await expect(hints.nth(0)).toContainText("[MATN] 1");
  await expect(hints.nth(1)).toContainText("[MATN] 2");
});

test("a file is a download, only for a signed-in participant", async ({ page, playwright }) => {
  await signIn(page, { to: `/ctf/${EVENT.frozen}/challenges/${CHALLENGE.crypto}` });
  const link = page.getByRole("main").getByRole("link", { name: ATTACHMENT.name, exact: true });
  const href = (await link.getAttribute("href")) ?? "";
  expect(href).toBe(
    `/ctf/events/${EVENT.frozen}/challenges/${CHALLENGE.crypto}/attachments/${ATTACHMENT.id}`,
  );
  const waiting = page.waitForEvent("download");
  await click(page, link);
  const download = await waiting;
  expect(download.suggestedFilename()).toBe(ATTACHMENT.name);
  expect(await readFile(await download.path(), "utf8")).toBe(ATTACHMENT.text);

  const answer = await page.request.get(href);
  expect(answer.status()).toBe(200);
  expect(answer.headers()["content-type"]).toBe("application/octet-stream");
  expect(answer.headers()["content-disposition"]).toMatch(/^attachment/);
  expect(answer.headers()["x-content-type-options"]).toBe("nosniff");

  const anonymous = await playwright.request.newContext({ baseURL: new URL(page.url()).origin });
  expect((await anonymous.get(href)).status()).toBe(401);
  await anonymous.dispose();
});

test("an instance challenge starts a lab session and takes the learner's own flag", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await fakeTerminal(page);
  const user = await signIn(page, { to: `/ctf/${EVENT.running}` });
  const { t, main, join, card, submit } = parts(page, "uz");
  await click(page, join);
  await click(page, card(CHALLENGE.instance));
  const challenge = challengePath("uz", EVENT.running, CHALLENGE.instance);
  await expect(page).toHaveURL(challenge);

  await click(page, main.getByRole("button", { name: t.instance.start, exact: true }));
  await page.waitForURL(/\/uz\/play\/sessions\/[^/?]+\?event=running-ctf&challenge=/);
  const back = page.getByRole("link", { name: t.instance.back }).first();
  await expect(back).toHaveAttribute("href", challenge);

  // The session is alive: the challenge opens it again instead of starting another.
  await page.goto(challenge);
  await expect(main.getByRole("link", { name: t.instance.open, exact: true })).toHaveAttribute(
    "href",
    /\/uz\/play\/sessions\//,
  );
  await expect(main.getByRole("button", { name: t.instance.start, exact: true })).toHaveCount(0);

  // Another participant's flag is a wrong flag like any other; the learner's own is right.
  const { flag, otherFlag } = await ctfControl(page, user, {
    event: EVENT.running,
    flagOf: CHALLENGE.instance,
    otherFlagOf: CHALLENGE.instance,
  });
  await submit(otherFlag ?? "");
  await expect(main.getByText(t.flag.wrong, { exact: true })).toBeVisible();
  await submit(flag ?? "");
  const status = main.getByRole("status").filter({ hasText: "+500" });
  await expect(status).toContainText(t.flag.firstBlood);
});

test("an invite event takes its code; a team event needs a team", async ({ page }) => {
  await signIn(page, { to: `/ctf/${EVENT.invite}`, locale: "en" });
  const { t, main, join, cards } = parts(page, "en");
  await expect(page.locator("#ctf-event-title + *")).toHaveText(t.states.scheduled);
  const code = main.getByLabel(t.join.code, { exact: true });
  await code.fill("WRONG");
  await click(page, join);
  await expect(main.getByRole("alert")).toContainText("ctf-invite-wrong");
  await code.fill(INVITE_CODE);
  await click(page, join);
  await expect(join).toHaveCount(0);
  // Before the start there is the card only.
  await expect(main).toContainText(t.notStarted);
  await expect(cards).toHaveCount(0);

  await page.goto(eventPath("en", EVENT.teams));
  await click(page, join);
  await expect(main).toContainText(t.teamFirst);
  await main.getByLabel(t.team.name, { exact: true }).fill("[ISM] jamoa");
  await click(page, main.getByRole("button", { name: t.team.create, exact: true }));
  await expect(main.getByTestId("team-code")).toHaveText(/^T-[0-9a-f]{8}$/);
  await expect(main).not.toContainText(t.teamFirst);
  await expect(main.getByRole("row").filter({ hasText: "[ISM] jamoa" })).toBeVisible();
});

test("a finished event can be read and takes no flags", async ({ page }) => {
  await signIn(page, { to: `/ctf/${EVENT.finished}/challenges/${CHALLENGE.web}` });
  const { t, main, flag } = parts(page, "uz");
  await expect(main).toContainText(t.flag.closed);
  await expect(flag).toHaveCount(0);
  await expect(page.locator("[data-live]")).toHaveCount(0);
});

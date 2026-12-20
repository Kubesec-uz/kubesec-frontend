import { expect, test, type Page } from "@playwright/test";
import { CLASS_CO, CLASS_NEW, CLASS_STUDENT, CLASS_TEACHER, JOIN_CODE } from "../api/classroom.ts";
import { LESSON } from "../api/live.ts";
import { API_URL, HAS_HLS } from "./env.ts";
import {
  click,
  fakeChat,
  moving,
  roundTrip,
  runningAnimations,
  signIn,
  signInAs,
  watchErrors,
} from "./helpers.ts";

/**
 * Key learner flows, clicked with the real mouse, against the fixture API (api/). Every test that
 * needs an account signs in as a new learner, so each starts fresh.
 */

const COURSE = "/learn/pod-security-standards";

test("sign-in: the cabinet asks for it and leads back; signing out ends the session", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signInAs(page, "aziza.kirish@example.test");
  // No form of this app in between: the protected page leads to the identity server and back.
  const seen: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) seen.push(new URL(frame.url()).pathname);
  });
  await page.goto("/settings?x=1");
  await expect(page).toHaveURL(/\/settings\?x=1$/);
  expect(seen).not.toContain("/login");

  // Browser code must not be able to read the tokens.
  const session = await (await page.request.get("/api/auth/session")).text();
  expect(session).toContain("aziza.kirish@example.test");
  expect(session).not.toContain("eyJ");

  await click(page, page.getByRole("button", { name: "Hisobdan chiqish" }));
  await expect(page).toHaveURL(/\/$/);
  errors.expectNone();
});

test("sign-in: the header links lead back to the page the visitor was on", async ({ page }) => {
  const errors = watchErrors(page);
  await signInAs(page, "aziza.qaytish@example.test");
  await page.goto("/courses");
  // The address is /courses before the click too: wait for the way back from the sign-in.
  const back = page.waitForResponse("**/api/auth/callback/keycloak?*");
  await click(page, page.getByRole("banner").getByRole("link", { name: "Kirish", exact: true }));
  await back;
  await expect(page).toHaveURL(/\/courses$/);
  await expect(page.getByRole("banner").getByRole("link", { name: "Kirish" })).toHaveCount(0);
  errors.expectNone();
});

test("sign-in: registering from the landing page opens the dashboard", async ({ page }) => {
  await signInAs(page, "aziza.yangi@example.test");
  const asked = page.waitForRequest("**/openid-connect/auth?*");
  await page.goto("/");
  await click(page, page.getByRole("banner").getByRole("link", { name: "Roʻyxatdan oʻtish" }));
  // The identity server is asked for its registration page, with PKCE.
  const query = new URL((await asked).url()).searchParams;
  expect(query.get("prompt")).toBe("create");
  expect(query.get("code_challenge_method")).toBe("S256");
  expect(query.get("response_type")).toBe("code");
  await expect(page).toHaveURL(/\/learn$/);
});

test("sign-in: an error that comes back is shown, with a way to try again", async ({ page }) => {
  await page.goto("/login?error=OAuthCallbackError");
  await expect(page.locator("p[role=alert]")).toContainText("Kirib boʻlmadi");
  await expect(page.getByRole("link", { name: "Qayta urinish" })).toHaveAttribute(
    "href",
    "/auth/start?mode=login",
  );
});

test("lab: an unconfirmed e-mail shows the notice, and the message can be sent again", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const user = await signIn(page, { role: "yangi", to: `${COURSE}/lab/pod-security-03` });
  await expect(
    page.getByRole("heading", { name: "Laboratoriyani boshlash uchun emailingizni tasdiqlang" }),
  ).toBeVisible();
  await expect(page.getByText(user)).toBeVisible();
  await expect(page.getByRole("region", { name: "Lab terminali" })).toHaveCount(0);
  const resend = page.getByRole("button", { name: "Xatni qayta yuborish" });
  await click(page, resend);
  await expect(page.getByRole("status")).toContainText("Xat yuborildi");
  await click(page, resend);
  await expect(page.locator("p[role=alert]")).toContainText("Bir daqiqadan soʻng");
  errors.expectNone();
});

test("home: header menu, catalogue tabs and the hero demo", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");

  // Reduced motion (the config): the hero's last frame at once, nothing moving.
  const hero = page.locator("main > section").first();
  await expect(hero.getByText("pod/debug created")).toBeVisible();
  await expect(hero.getByText("✓ Bajarildi")).toBeVisible();
  await expect(hero.getByText("+10")).toBeVisible();
  await expect(hero.getByText("Tekshirilmoqda…")).toBeHidden();
  expect(await hero.evaluate((section) => section.getAnimations({ subtree: true }).length)).toBe(0);
  // The floating cards are for wide screens only (hidden at 1280px and below).
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(hero.getByText("✓ Bajarildi")).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });

  await click(page, page.getByRole("tab", { name: "Kasb treklari" }));
  await expect(page.getByRole("tab", { name: "Kasb treklari" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await click(page, page.getByRole("button", { name: "Oʻrganish" }));
  await expect(page.getByRole("menuitem")).toHaveText([
    "Kurslar",
    "Oʻquv yoʻllari",
    "Darsliklar",
    "Maqolalar",
  ]);
  await click(page, page.getByRole("menuitem", { name: "Kurslar" }));
  await expect(page).toHaveURL(/\/courses$/);
  errors.expectNone();
});

test("courses: level filter, search, empty state and reset", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/courses");
  const cards = page.locator('main a[href^="/courses/"]');
  await expect(cards).toHaveCount(6);

  const pro = page.getByRole("radio", { name: "Pro" });
  await click(page, pro);
  await expect(pro).toHaveAttribute("aria-checked", "true");
  await expect(cards).toHaveCount(5);
  await click(page, page.getByRole("checkbox", { name: "Yuqori" }));
  await expect(cards).toHaveCount(1);

  await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }).first());
  await expect(cards).toHaveCount(6);
  await expect(pro).toHaveAttribute("aria-checked", "false");

  await click(page, page.getByRole("searchbox", { name: "Kurs qidirish" }));
  await page.keyboard.type("zzz");
  await expect(cards).toHaveCount(0);
  await expect(page.locator("main [role=status]")).toContainText("Hech narsa topilmadi");

  await click(
    page,
    page.locator("main [role=status]").getByRole("button", { name: "Filtrlarni tozalash" }),
  );
  await expect(cards).toHaveCount(6);
  await click(page, cards.first());
  await expect(page).toHaveURL(/\/courses\/[a-z0-9-]+$/);
  errors.expectNone();
});

test("checkout: period, payment method, a failed and a paid order", async ({ page }) => {
  const errors = watchErrors(page);
  const user = await signIn(page, { to: "/checkout" });
  await expect(page.getByText("Pro · oylik")).toBeVisible();

  const yearly = page.getByRole("radio", { name: /Yillik/ });
  await click(page, yearly);
  await expect(yearly).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Pro · yillik")).toBeVisible();

  const clickPay = page.getByRole("radio", { name: /Click/ });
  await click(page, clickPay);
  await expect(clickPay).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radio", { name: /Payme/ })).toHaveAttribute("aria-checked", "false");

  // The fixture's provider refuses yearly orders.
  const pay = page.getByRole("button", { name: "Toʻlovga oʻtish" });
  await click(page, pay);
  await expect(page.locator("main [role=alert]")).not.toBeEmpty();
  await click(page, page.getByRole("radio", { name: /Oylik/ }));
  await click(page, pay);
  await expect(page).toHaveURL(/\/checkout\/[0-9a-f-]{36}$/);
  // The count billing-off.spec.ts expects to stay 0 (the refused yearly order counts too).
  const calls = await page.request.get(`${API_URL}/e2e/checkouts?user=${encodeURIComponent(user)}`);
  expect(await calls.json()).toEqual({ calls: 2 });
  errors.expectNone();
});

test("lesson: player controls", async ({ page }) => {
  test.skip(!HAS_HLS, "no dev stream: pnpm --filter @kubesec/web dev:hls, then build");
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/privileged-baseline-restricted` });

  const speed = page.getByRole("button", { name: /^Tezlik / });
  await click(page, speed);
  await expect(speed).not.toHaveAccessibleName("Tezlik 1x");

  const captions = page.getByRole("button", { name: "Subtitrlar CC" });
  const pressed = await captions.getAttribute("aria-pressed");
  await click(page, captions);
  await expect(captions).not.toHaveAttribute("aria-pressed", pressed ?? "");

  await click(page, page.getByRole("button", { name: "Ijro etish" }));
  await expect
    .poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime), {
      timeout: 10_000,
    })
    .toBeGreaterThan(0);
  errors.expectNone();
});

for (const engine of ["native HLS", "hls.js"]) {
  test(`lesson: with ${engine}, the video loads only when it is played`, async ({ page }) => {
    test.skip(!HAS_HLS, "no dev stream: pnpm --filter @kubesec/web dev:hls, then build");
    const errors = watchErrors(page);
    if (engine === "hls.js") {
      // This Chromium plays HLS itself; without that the player takes hls.js.
      await page.addInitScript(() => {
        const canPlayType = HTMLMediaElement.prototype.canPlayType;
        HTMLMediaElement.prototype.canPlayType = function (type) {
          return type.includes("mpegurl") ? "" : canPlayType.call(this, type);
        };
      });
    }
    const segments: string[] = [];
    page.on("request", (request) => {
      if (/\/dev-hls\/.*\.(mp4|m4s)$/.test(request.url())) segments.push(request.url());
    });
    await signIn(page, { to: `${COURSE}/privileged-baseline-restricted` });
    // Settled: before the fix the segments (megabytes) were fetched by now.
    await page.waitForLoadState("networkidle");
    expect(segments).toEqual([]);
    await expect(page.locator("video")).toHaveJSProperty("readyState", 0);

    await click(page, page.getByRole("button", { name: "Ijro etish" }));
    await expect
      .poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime), {
        timeout: 10_000,
      })
      .toBeGreaterThan(0);
    expect(segments.length).toBeGreaterThan(0);
    errors.expectNone();
  });
}

test("lesson: completing a video, a text and a quiz", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/privileged-baseline-restricted` });
  await click(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  await expect(page.getByText("✓ Dars tugatildi")).toBeVisible();
  // What the API credited (640 before), and the learner goes on from the next lesson's link.
  const status = page.locator("main [role=status]").first();
  await expect(status).toContainText("+10 KUBE");
  await expect(status).toContainText("Jami: 650 KUBE");
  await expect(page.getByRole("link", { name: /^Keyingi:/ })).toBeFocused();

  await page.goto(`${COURSE}/capabilities`);
  await click(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  await expect(page.getByText("✓ Dars tugatildi")).toBeVisible();
  await expect(status).toContainText("Jami: 660 KUBE");

  await page.goto(`${COURSE}/modul-testi`);
  const send = page.getByRole("button", { name: "Javoblarni yuborish" });
  await expect(send).toBeDisabled();
  for (const name of ["Klaster", "privileged", "Ha"]) {
    await click(page, page.getByRole("radio", { name, exact: true }));
  }
  await click(page, send);
  const result = page.locator("main [role=status]");
  await expect(result).toContainText("0%");
  await click(page, result.getByRole("button"));
  for (const name of ["Namespace", "baseline", "Yoʻq"]) {
    await click(page, page.getByRole("radio", { name, exact: true }));
  }
  await click(page, send);
  await expect(result).toContainText("100%");
  await expect(result).toContainText("+20 KUBE");
  errors.expectNone();
});

test("lesson: the last lesson finishes the course: a celebration, then the certificate", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { role: "oxir", to: `${COURSE}/enforce-audit-warn-rejimlari` });
  const next = page.getByRole("link", { name: /^Keyingi:/ });
  await click(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  const dialog = page.getByRole("dialog", { name: "Tabriklaymiz, kursni tugatdingiz!" });
  await expect(dialog).toBeVisible();
  // The lesson's points and the course bonus, as credited.
  await expect(page.locator("main [role=status]").first()).toContainText("+110 KUBE");
  await expect(dialog.getByRole("heading", { name: "Pod Security Standards" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Sertifikatlar" })).toBeVisible();
  // Reduced motion: the badge without confetti, and nothing moves.
  await expect(dialog.locator(".motion-confetti")).toBeHidden();
  await expect.poll(() => moving(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(next).toBeFocused();
  // Once: the course is finished when the page opens again, so nothing is celebrated.
  await page.reload();
  await expect(page.getByText("✓ Dars tugatildi")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  errors.expectNone();
});

test("lab: terminal, hint, the stop dialog and reporting it as done", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/lab/pod-security-03` });

  const terminal = page.getByRole("region", { name: "Lab terminali" });
  const rows = terminal.locator(".xterm-rows");
  // The (mock) socket takes input once it is open, i.e. after the opening transcript is shown.
  await expect(rows).toContainText("restricted:latest");
  await click(page, terminal);
  await page.keyboard.type("kubectl get pods");
  await page.keyboard.press("Enter");
  await expect(rows).toContainText("kubectl get pods");

  const hint = page.getByRole("button", { name: "Maslahat" });
  await click(page, hint);
  await expect(hint).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#lab-hint")).toBeVisible();

  await click(page, page.getByRole("button", { name: "Labni toʻxtatish" }));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Labni toʻxtatasizmi?");
  await click(page, dialog.getByRole("button", { name: "Bekor qilish" }));
  await expect(dialog).toHaveCount(0);

  // The sample session checks the steps; the design's transcript has run them all.
  await click(page, page.getByRole("button", { name: "Tekshirish" }));
  await expect(page.getByText("✓ Barcha tekshiruvlar oʻtdi. Lab yakunlandi.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tekshirish" })).toHaveCount(0);
  errors.expectNone();
});

test("lab session: a new environment, a failed check, a passed one, a lost connection", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/lab/pod-security-03?labSeconds=1800` });
  const terminal = page.getByRole("region", { name: "Lab terminali" });
  const status = page.getByRole("banner").getByRole("status");
  await expect(status).toHaveText("klaster tayyor");

  // "Qayta boshlash": the steps of a new environment, then an empty shell.
  await click(page, page.getByRole("button", { name: "Qayta boshlash" }));
  const provisioning = page.getByRole("region", { name: "Muhit tayyorlanmoqda…" });
  await expect(provisioning).toBeVisible();
  await expect(status).toHaveText("ulanmoqda…");
  await expect(provisioning.getByRole("progressbar")).toBeVisible();
  await expect(provisioning).toBeHidden();
  await expect(status).toHaveText("klaster tayyor");
  const rows = terminal.locator(".xterm-rows");
  await expect(rows).toContainText("student@lab:~$");
  await expect(rows).not.toContainText("restricted:latest");

  // Nothing has run yet: the check says which steps failed, with the hint.
  await click(page, page.getByRole("button", { name: "Tekshirish" }));
  await expect(page.getByRole("region", { name: "Shartlar tekshirilmoqda…" })).toBeVisible();
  const failed = page.getByRole("region", { name: "0 / 3 shart bajarildi" });
  await expect(failed).toBeVisible();
  await expect(failed).toContainText("Maslahat: Namespace labelʼi");
  await click(page, failed.getByRole("button", { name: "Maslahatlar" }));
  await expect(page.locator("#lab-hint")).toBeFocused();

  // Run the three commands, check again: done, and reported.
  await click(page, terminal);
  for (const command of [
    "kubectl get ns team-a --show-labels",
    "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted",
    "kubectl apply -f privileged-pod.yaml -n team-a",
  ]) {
    await page.keyboard.type(command);
    await page.keyboard.press("Enter");
  }
  await expect(rows).toContainText("restricted:latest");
  await click(page, failed.getByRole("button", { name: "Qayta tekshirish" }));
  await expect(page.getByText("✓ Barcha tekshiruvlar oʻtdi. Lab yakunlandi.")).toBeVisible();

  // The network drops: the terminal says it is reconnecting, and comes back with it.
  await page.context().setOffline(true);
  await expect(page.getByText("Qayta ulanmoqda… (1/5)")).toBeVisible();
  await expect(status).toHaveText("ulanmoqda…");
  await page.context().setOffline(false);
  await expect(page.getByText(/Qayta ulanmoqda/)).toHaveCount(0);
  await expect(status).toHaveText("klaster tayyor");
  errors.expectNone();
});

test("lab session: the last five minutes warn, and extending the session ends the warning", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/lab/pod-security-03?labSeconds=302` });
  const warning = page.getByRole("region", { name: "Sessiya tugayapti" });
  await expect(warning).toBeVisible();
  await expect(warning).toContainText("5 daqiqa qoldi");
  const toasts = page.getByRole("region", { name: /Bildirishnomalar/ });
  await expect(toasts).toContainText("Sessiya tugayapti");
  await click(page, warning.getByRole("button", { name: "Uzaytirish (+15 daq)" }));
  await expect(warning).toBeHidden();
  // The toast goes with the warning.
  await expect(toasts.getByText("Sessiya tugayapti")).toHaveCount(0);
  errors.expectNone();
});

test("lab session: when time is up the environment is gone, and a new one can start", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/lab/pod-security-03?labSeconds=2` });
  const ended = page.getByRole("region", { name: "Sessiya yakunlandi" });
  await expect(ended).toBeVisible();
  await expect(ended).toContainText("Natija: bajarilmagan.");
  await expect(page.getByRole("banner").getByRole("status")).toHaveText("sessiya tugadi");
  // The "ending soon" toast of the last seconds went with the session.
  await expect(
    page.getByRole("region", { name: /Bildirishnomalar/ }).getByText("Sessiya tugayapti"),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tekshirish" })).toBeDisabled();
  await click(page, ended.getByRole("button", { name: "Qayta boshlash" }));
  await expect(page.getByRole("region", { name: "Muhit tayyorlanmoqda…" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Lab terminali" }).locator(".xterm-rows"),
  ).toContainText("student@lab:~$");
  errors.expectNone();
});

test("overlays: focus moves in, Esc closes them, focus returns to the trigger", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/lab/pod-security-03` });

  // A dangerous dialog: focus starts on "Bekor qilish"; a click beside it does not close it.
  const stop = page.getByRole("button", { name: "Labni toʻxtatish" });
  await click(page, stop);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Bekor qilish" })).toBeFocused();
  await page.mouse.click(8, 8);
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(stop).toBeFocused();

  // A header menu.
  await page.goto("/");
  const practice = page.getByRole("banner").getByRole("button", { name: "Amaliyot" });
  await click(page, practice);
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(practice).toBeFocused();
  errors.expectNone();
});

test("overlays: every menu and dialog gives the focus back when it closes", async ({ page }) => {
  const errors = watchErrors(page);
  const menu = page.getByRole("menu");
  const dialog = page.getByRole("dialog");

  // The header's menus.
  await page.goto("/");
  for (const name of ["Oʻrganish", "Amaliyot", "CTF"]) {
    await roundTrip(page, page.getByRole("banner").getByRole("button", { name }), menu);
  }
  // The dashboard's courses menu; the playgrounds' sort.
  await signIn(page);
  await roundTrip(page, page.getByRole("button", { name: "Kurslarim" }), menu);
  await page.goto("/play");
  await roundTrip(page, page.getByRole("button", { name: /^Saralash:/ }), menu);
  // The lab's stop dialog, by Esc and by "Bekor qilish".
  await page.goto(`${COURSE}/lab/pod-security-03`);
  const stop = page.getByRole("button", { name: "Labni toʻxtatish" });
  await roundTrip(page, stop, dialog);
  await roundTrip(page, stop, dialog, {
    close: () => click(page, dialog.getByRole("button", { name: "Bekor qilish" })),
  });
  // The exam's finish dialog.
  await page.goto(`${COURSE}/exam`);
  await click(page, page.locator("main form button"));
  await roundTrip(page, page.getByRole("button", { name: "Yakunlash" }), dialog);
  // A dialog opened from a menu item goes back to the menu's button; the drawer to its own.
  // (The course's celebration, which nothing opens, gives it to the next lesson's link: see
  // "the last lesson finishes the course".)
  await page.goto("/dev/states#overlays");
  const overlays = page.locator("#overlays");
  const actions = overlays.getByRole("button", { name: "Amallar" });
  await click(page, actions);
  await roundTrip(page, page.getByRole("menuitem", { name: "Oʻchirish…" }), dialog, {
    back: actions,
  });
  await roundTrip(page, overlays.getByRole("button", { name: "Menyu (drawer)" }), dialog);
  errors.expectNone();
});

test("exam: start, answer, go back, terminals, finish and the result page", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: `${COURSE}/exam` });
  await click(page, page.locator("main form button"));

  const question = page.locator("h2#exam-question");
  const first = await question.innerText();
  const namespace = page.getByRole("radio", { name: "Namespace" });
  await click(page, namespace);
  await expect(namespace).toHaveAttribute("aria-checked", "true");
  await click(page, page.getByRole("button", { name: "Javobni tasdiqlash" }));
  await expect(question).not.toHaveText(first);
  // Reduced motion: the next question is simply there (a short fade at most).
  await expect.poll(() => moving(page)).toEqual([]);

  await click(page, page.getByRole("button", { name: "Oldingi" }));
  await expect(question).toHaveText(first);
  await expect(namespace).toHaveAttribute("aria-checked", "true");

  await click(page, page.getByRole("tab", { name: "Maslahat" }));
  await expect(page.getByRole("tab", { name: "Maslahat" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await click(page, page.getByRole("tab", { name: "Savol" }));

  await click(page, page.getByRole("button", { name: "Yangi terminal" }));
  await expect(page.getByRole("tab", { name: "Terminal 2" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await click(page, page.getByRole("tab", { name: "Terminal 1" }));
  await expect(page.getByRole("region", { name: "Terminal 1" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Terminal 2" })).toBeHidden();

  await click(page, page.getByRole("button", { name: "Yakunlash" }));
  await expect(page.getByRole("dialog")).toContainText("2 ta savolning javobi tasdiqlanmagan");
  await click(page, page.getByRole("button", { name: "Ha, yakunlash" }));
  await expect(page).toHaveURL(/\/exam\/result\?attempt=/);
  // One of the three questions was answered, correctly.
  await expect(page.locator("main")).toContainText("1/3");
  // Reduced motion: the score, the tiles and every answer at once, nothing moving.
  await expect(page.getByRole("region", { name: "Javoblar tahlili" }).locator("li")).toHaveCount(3);
  await expect.poll(() => moving(page)).toEqual([]);
  errors.expectNone();
});

test("leaderboard: another period ranks everyone again; the learner's own place is marked", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/ctf" });
  const podium = page.getByRole("list", { name: "Eng yaxshi uchlik" });
  const table = page.getByRole("region", { name: "Reyting jadvali" });
  await expect(podium.getByRole("listitem").filter({ hasText: "Siz" })).toContainText("#3");
  // The month: the learner fourth, in the table, on the design's blue row.
  await click(page, page.getByRole("link", { name: "Oy" }));
  const own = table.locator("tr", { hasText: "Siz" });
  await expect(own).toContainText("#4");
  await expect(own).toHaveClass(/bg-accent-soft/);
  await expect(podium.getByText("Siz")).toHaveCount(0);
  // Reduced motion: the new order is simply there.
  await expect.poll(() => moving(page)).toEqual([]);
  await click(page, page.getByRole("link", { name: "Hafta" }));
  await expect(podium.getByRole("listitem").filter({ hasText: "Siz" })).toContainText("#1");
  await expect(own).toHaveCount(0);
  await expect.poll(() => moving(page)).toEqual([]);
  errors.expectNone();
});

test("playgrounds: category, search, sort, pages and cluster size", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/play" });
  const names = page.locator("main ul li .font-bold");
  const all = await names.count();
  expect(all).toBeGreaterThan(0);

  await click(page, page.getByText("Xavfsizlik", { exact: true }));
  await expect.poll(() => names.count()).toBeLessThan(all);
  await click(page, page.getByText("Xavfsizlik", { exact: true }));

  const search = page.getByRole("searchbox", { name: "Muhit qidirish" });
  await click(page, search);
  await page.keyboard.type("zzz");
  await expect(page.locator("main [role=status]")).toBeVisible();
  await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }));
  await expect(names).toHaveCount(all);

  await click(page, page.getByRole("button", { name: /Saralash/ }));
  await click(page, page.getByRole("menuitemradio", { name: "A–Z" }));
  await expect(page.getByRole("button", { name: /Saralash/ })).toContainText("A–Z");

  await click(page, page.getByRole("button", { name: "2-sahifa" }));
  await expect(page.getByRole("button", { name: "2-sahifa" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  const three = page.getByRole("radio", { name: "3 node" });
  await click(page, three);
  await expect(three).toHaveAttribute("aria-checked", "true");

  await click(page, page.getByRole("link", { name: "SERVERLARIM" }));
  await expect(page).toHaveURL(/\/play\/servers$/);
  errors.expectNone();
});

test("profile, CTF and community tabs", async ({ page }) => {
  const errors = watchErrors(page);
  const selected = page.locator("[role=tab][aria-selected=true]");

  await signIn(page, { to: "/profile" });
  await click(page, page.getByRole("tab", { name: "YUTUQLAR" }));
  await expect(selected).toHaveText("YUTUQLAR");

  await page.goto("/ctf/competitions");
  await click(page, page.getByRole("tab", { name: "REYTING" }));
  await expect(selected).toHaveText("REYTING");
  await click(page, page.getByRole("link", { name: "Oy", exact: true }));
  await expect(page).toHaveURL(/\?period=month$/);

  await page.goto("/community");
  await click(page, page.getByRole("tab", { name: "Forum" }));
  await expect(selected).toHaveText("Forum");
  await expect(page.getByRole("tabpanel")).toContainText("NetworkPolicy");
  // The open tab is in the address: a reload opens it again.
  await expect(page).toHaveURL(/\/community\?tab=forum$/);
  await page.reload();
  await expect(selected).toHaveText("Forum");
  errors.expectNone();
});

test.describe("community forum", () => {
  const THREAD = "NetworkPolicy ishlamayapti: CNI qoʻllab-quvvatlaydimi?";
  /** The fixture's designed threads 1–3 (e2e/api/forum.ts) and the signed-in user's hidden one. */
  const forumThread = (n: number) => `00000000-0000-7000-8000-00000000031${n}`;
  const HIDDEN_THREAD = "00000000-0000-7000-8000-000000000320";
  const rows = (page: Page) =>
    page.getByRole("list", { name: "Forum savollari" }).getByRole("listitem");

  test("a learner opens a thread from the list and replies; no hide controls", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/community?tab=forum" });
    await click(page, page.getByRole("link", { name: THREAD }));
    await expect(page).toHaveURL(/\/community\/threads\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(THREAD);
    // The body is plain text, its line breaks kept.
    await expect(page.locator("article")).toContainText("Ikkinchi qator.");
    await expect(page.getByRole("heading", { name: "Javoblar (1)" })).toBeVisible();
    await expect(page.getByRole("button", { name: /yashirish/i })).toHaveCount(0);

    await page.getByRole("textbox", { name: "Javobingiz" }).fill("Calico bilan ishladi, rahmat!");
    await click(page, page.getByRole("button", { name: "Javob berish" }));
    await expect(page.locator("main li", { hasText: "Calico bilan ishladi" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Javoblar (2)" })).toBeVisible();
    // A success clears the form.
    await expect(page.getByRole("textbox", { name: "Javobingiz" })).toHaveValue("");

    await click(page, page.getByRole("link", { name: "← Forum" }));
    await expect(page).toHaveURL(/\/community\?tab=forum$/);
    await expect(rows(page).filter({ hasText: THREAD })).toContainText("2 javob");
    errors.expectNone();
  });

  test("signed out: the tag filter, the second page and a link to sign in", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/community?tab=forum");
    await expect(page.getByRole("link", { name: "Savol berish uchun kiring" })).toBeVisible();
    await expect(rows(page)).toHaveCount(20);
    await click(page, page.getByRole("link", { name: "Keyingi sahifa →" }));
    await expect(page).toHaveURL(/tab=forum&cursor=20$/);
    await expect(rows(page)).toHaveCount(5);
    await click(page, page.getByRole("link", { name: "← Birinchi sahifa" }));
    await expect(rows(page)).toHaveCount(20);

    await click(page, page.getByRole("link", { name: "#cks" }));
    await expect(page).toHaveURL(/tab=forum&tag=cks$/);
    await expect(page.getByText("#cks tegi boʻyicha savollar")).toBeVisible();
    await expect(rows(page)).toHaveCount(1);
    await click(page, page.getByRole("link", { name: "Barcha savollar" }));
    await expect(page).toHaveURL(/\/community\?tab=forum$/);
    await expect(rows(page)).toHaveCount(20);

    // Events: signed-out visitors are offered an account.
    await click(page, page.getByRole("tab", { name: "Tadbirlar" }));
    await expect(page).toHaveURL(/\/community$/);
    await expect(page.getByRole("link", { name: "Roʻyxatdan oʻtish" }).first()).toBeVisible();
    // The Telegram group's address is not known yet: no link to "#".
    await expect(page.getByRole("link", { name: "Telegram guruh" })).toHaveCount(0);

    // What a moderator hid is not for visitors.
    expect((await page.goto("/community/threads/" + HIDDEN_THREAD))?.status()).toBe(404);
    await page.goto("/community/threads/" + forumThread(2));
    await expect(page.getByRole("heading", { name: "Javoblar (2)" })).toBeVisible();
    await expect(page.locator("main li")).toHaveCount(2);
    errors.expectNone();
  });

  test("a new question: a wrong tag is explained and the text kept, then it opens", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/community?tab=forum" });
    // Signed in: events have no sign-up of their own yet, so there is no button.
    await click(page, page.getByRole("button", { name: "Savol berish" }));
    const dialog = page.getByRole("dialog", { name: "Yangi savol" });
    await dialog
      .getByRole("textbox", { name: "Sarlavha" })
      .fill("Helm chart imzosi qanday tekshiriladi?");
    await dialog.getByRole("textbox", { name: "Teg" }).fill("helm chart");
    await dialog
      .getByRole("textbox", { name: "Savolingiz" })
      .fill("cosign bilan\nimzolangan chart");
    await click(page, dialog.getByRole("button", { name: "Joylash" }));
    await expect(dialog.getByText("Teg 2 tadan 30 tagacha belgi")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Savolingiz" })).toHaveValue(
      "cosign bilan\nimzolangan chart",
    );

    await dialog.getByRole("textbox", { name: "Teg" }).fill("#Helm");
    await click(page, dialog.getByRole("button", { name: "Joylash" }));
    await expect(page).toHaveURL(/\/community\/threads\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Helm chart imzosi qanday tekshiriladi?",
    );
    await expect(page.getByRole("link", { name: "#helm" })).toBeVisible();
    await expect(page.getByText("Hali javob yoʻq.")).toBeVisible();
    errors.expectNone();
  });

  test("a moderator hides a reply, an article comment and the thread", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { role: "moderator", to: "/community?tab=forum" });
    await click(page, page.getByRole("link", { name: "CKS imtihoniga tayyorgarlik tajribasi" }));
    await expect(page.getByRole("heading", { name: "Javoblar (3)" })).toBeVisible();
    const hides = page.getByRole("button", { name: "[FOYDALANUVCHI] izohini yashirish" });
    await expect(hides).toHaveCount(3);
    await click(page, hides.first());
    const confirm = page.getByRole("dialog", { name: "Izoh yashirilsinmi?" });
    await click(page, confirm.getByRole("button", { name: "Yashirish" }));
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("region", { name: /Bildirishnomalar/ })).toContainText(
      "Izoh yashirildi",
    );
    await expect(page.getByRole("heading", { name: "Javoblar (2)" })).toBeVisible();
    await expect(hides).toHaveCount(2);

    await click(page, page.getByRole("button", { name: "Mavzuni yashirish" }));
    const thread = page.getByRole("dialog", { name: "Mavzu yashirilsinmi?" });
    await click(page, thread.getByRole("button", { name: "Yashirish" }));
    await expect(page).toHaveURL(/\/community\?tab=forum$/);
    await expect(page.getByRole("region", { name: /Bildirishnomalar/ })).toContainText(
      "Mavzu yashirildi",
    );
    await expect(rows(page).filter({ hasText: "CKS imtihoniga" })).toHaveCount(0);

    await page.goto("/articles/klasterdagi-5-ta-xato-sozlama");
    const comment = page.locator("main li", { hasText: "[Izoh matni]" });
    await expect(comment).toBeVisible();
    await click(page, comment.getByRole("button", { name: /izohini yashirish/ }));
    await click(
      page,
      page
        .getByRole("dialog", { name: "Izoh yashirilsinmi?" })
        .getByRole("button", { name: "Yashirish" }),
    );
    await expect(comment).toHaveCount(0);
    await expect(page.getByText("Hali izoh yoʻq.")).toBeVisible();
    errors.expectNone();
  });

  test("a teacher hides comments only on their class's lesson, not in the forum", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { role: "teacher", to: "/community/threads/" + forumThread(3) });
    await expect(page.getByRole("heading", { name: "Javoblar (3)" })).toBeVisible();
    await expect(page.getByRole("button", { name: /yashirish/i })).toHaveCount(0);
    await page.goto("/articles/klasterdagi-5-ta-xato-sozlama");
    await expect(page.locator("main li", { hasText: "[Izoh matni]" })).toBeVisible();
    await expect(page.getByRole("button", { name: /yashirish/i })).toHaveCount(0);

    // Another lesson of the course, which the teacher's class does not have.
    await page.goto("/learn/pod-security-standards/konteynerdan-qochish-misollari");
    await expect(page.locator("main li", { hasText: "[Dars haqida izoh]" })).toBeVisible();
    await expect(page.getByRole("button", { name: /yashirish/i })).toHaveCount(0);

    await page.goto("/learn/pod-security-standards/pod-hujum-yuzasi");
    const comment = page.locator("main li", { hasText: "[Dars haqida izoh]" });
    await click(page, comment.getByRole("button", { name: /izohini yashirish/ }));
    await click(
      page,
      page
        .getByRole("dialog", { name: "Izoh yashirilsinmi?" })
        .getByRole("button", { name: "Yashirish" }),
    );
    await expect(comment).toHaveCount(0);
    await expect(page.getByText("Hali izoh yoʻq.")).toBeVisible();
    // The lesson's own comment form still works for the teacher.
    await page.getByRole("textbox", { name: "Izohingiz" }).fill("Bu dars sinfimiz uchun majburiy.");
    await click(page, page.getByRole("button", { name: "Yuborish" }));
    await expect(page.locator("main li", { hasText: "sinfimiz uchun majburiy" })).toBeVisible();
    errors.expectNone();
  });

  test("the author still sees what a moderator hid, marked so; nobody else does", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/community/threads/" + forumThread(2) });
    const mine = page.locator("main li", { hasText: "[Yashirilgan javobim]" });
    await expect(mine).toContainText("Moderator yashirgan · faqat siz koʻrasiz");
    // The count is the visible replies, and there is no hide control on one's own hidden reply.
    await expect(page.getByRole("heading", { name: "Javoblar (2)" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Javobingiz" })).toBeVisible();

    await page.goto("/community/threads/" + HIDDEN_THREAD);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mening yashirilgan savolim");
    await expect(page.getByRole("status")).toContainText("Bu savolni moderator yashirdi");
    await expect(page.getByRole("textbox", { name: "Javobingiz" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Javob yozish uchun kiring" })).toHaveCount(0);

    await page.goto("/community?tab=forum&tag=cks");
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page)).not.toContainText("Mening yashirilgan savolim");
    errors.expectNone();
  });

  test("an API that does not answer: the forum tab says so, the other tabs still work", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/community?tab=forum&tag=xato");
    const panel = page.getByRole("tabpanel");
    await expect(panel.getByText("Nimadir notoʻgʻri ketdi")).toBeVisible();
    await expect(panel.getByText("Savollarni yuklab boʻlmadi.", { exact: false })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Qayta yuklash" })).toHaveAttribute(
      "href",
      "/community?tab=forum&tag=xato",
    );
    await click(page, page.getByRole("tab", { name: "Tadbirlar" }));
    await expect(page.getByRole("tabpanel")).toContainText("Online CTF: Cluster Escape");
    errors.expectNone();
  });

  test("a forum-reply notification opens its thread; a missing thread is a 404", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/notifications" });
    await click(page, page.getByRole("link", { name: "Forumda javob" }));
    await expect(page).toHaveURL(/\/community\/threads\/00000000-0000-7000-8000-000000000311$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(THREAD);

    for (const path of [
      "/community/threads/not-a-uuid",
      "/community/threads/00000000-0000-7000-8000-0000000003ff",
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
    errors.expectNone();
  });
});

test.describe("clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("certificates: copy link", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/profile/certificates" });
    await click(page, page.getByRole("button", { name: "Havolani nusxalash" }).first());
    await expect(page.getByRole("status").filter({ hasText: /^Nusxalandi$/ })).toBeAttached();
    // The blue toast of the Toasts board, in the notifications region.
    const toasts = page.getByRole("region", { name: /Bildirishnomalar/ });
    await expect(toasts.getByText("Havola nusxalandi")).toBeVisible();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toContain("/verify/");
    await page.goto(new URL(link).pathname);
    await expect(page.locator("main")).toContainText("RBAC va ServiceAccount");
    errors.expectNone();
  });
});

test("settings and notifications", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/settings" });
  const events = page.getByRole("switch", { name: "Hamjamiyat tadbirlari" });
  await expect(events).toHaveAttribute("aria-checked", "false");
  await click(page, events);
  await expect(events).toHaveAttribute("aria-checked", "true");

  await page.getByLabel("Shahar").fill("Samarqand");
  await click(page, page.getByRole("button", { name: "Saqlash" }));
  await expect(page.getByRole("status").filter({ hasText: "Saqlandi" })).toHaveText("✓Saqlandi");
  await expect.poll(() => moving(page)).toEqual([]);
  await page.reload();
  await expect(page.getByLabel("Shahar")).toHaveValue("Samarqand");
  await expect(events).toHaveAttribute("aria-checked", "true");

  await page.goto("/notifications");
  const unread = page.locator("main li[class*=bg-accent-soft]");
  await expect(unread).toHaveCount(2);
  // Reduced motion: the new ones are simply there.
  await expect.poll(() => moving(page)).toEqual([]);
  const dot = page
    .getByRole("banner")
    .getByRole("link", { name: "Bildirishnomalar" })
    .locator("span");
  await expect(dot).toHaveCount(1);
  const markAll = page.getByRole("button", { name: /Hammasini/ });
  await click(page, markAll);
  await expect(markAll).toBeDisabled();
  await expect(unread).toHaveCount(0);
  // All read: the bell's dot goes.
  await expect(dot).toHaveCount(0);
  errors.expectNone();
});

test("enrolling says so at once, keeps the toast and opens the course", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/courses/pod-security-standards" });
  await click(page, page.getByRole("button", { name: "Kursga yozilish" }));
  const toasts = page.getByRole("region", { name: /Bildirishnomalar/ });
  await expect(toasts.getByText("Kursga yozildingiz")).toBeVisible();
  await page.waitForURL(/\/learn\/pod-security-standards/);
  // The Toaster sits in the root layout: the toast is still there on the new page.
  await expect(toasts.getByText("Pod Security Standards — birinchi dars ochildi.")).toBeVisible();
  errors.expectNone();
});

test("enrolling that fails is taken back, with a toast to try again", async ({ page }) => {
  const errors = watchErrors(page);
  // The fixture answers 503 to enrolments of accounts whose name starts with "band".
  await signIn(page, { role: "band", to: "/courses/pod-security-standards" });
  await click(page, page.getByRole("button", { name: "Kursga yozilish" }));
  const toasts = page.getByRole("region", { name: /Bildirishnomalar/ });
  const failed = toasts.locator("li", { hasText: "Kursga yozilib boʻlmadi" });
  await expect(failed).toBeVisible();
  await expect(failed).toContainText("Xizmat hozir ishlamayapti");
  await expect(toasts.getByText("Kursga yozildingiz")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Kursga yozilish" })).toBeVisible();
  await expect(page).toHaveURL(/\/courses\/pod-security-standards$/);
  // "Qayta urinish" closes that toast and sends again; it fails again, one error toast stays.
  await click(page, failed.getByRole("button", { name: "Qayta urinish" }));
  await expect(failed).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kursga yozilish" })).toBeVisible();
  errors.expectNone();
});

test("route change: a thin bar runs at the top while the next page loads", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/courses");
  const bar = page.locator(".route-progress");
  await expect(bar).toHaveAttribute("aria-hidden", "true");
  await expect(bar).toHaveAttribute("data-state", "idle");
  await page.evaluate(() => {
    const element = document.querySelector(".route-progress")!;
    const seen: string[] = [];
    Object.assign(window, { routeStates: seen });
    new MutationObserver(() => seen.push(element.getAttribute("data-state") ?? "")).observe(
      element,
      { attributeFilter: ["data-state"] },
    );
  });
  await click(page, page.locator('main a[href^="/courses/"]').first());
  await page.waitForURL(/\/courses\/.+/);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { routeStates: string[] }).routeStates))
    .toEqual(expect.arrayContaining(["loading", "done"]));
  errors.expectNone();
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("landing: the hero's whole sequence, loops included, is over within 4.5 s", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    // WCAG 2.2.2 counts the hero as one moving thing: from its first animation's start to its
    // last one's end, the grid behind it included (a pseudo-element of the section).
    const hero = page.locator("main > section").first();
    const timing = await hero.evaluate((section) => {
      const now = Number(document.timeline.currentTime);
      const spans = section.getAnimations({ subtree: true }).map((animation) => {
        const start = animation.startTime === null ? now : Number(animation.startTime);
        const { delay = 0, endTime = Infinity } = animation.effect?.getComputedTiming() ?? {};
        return { from: start + delay, to: start + Number(endTime) };
      });
      return {
        count: spans.length,
        length: Math.max(...spans.map((s) => s.to)) - Math.min(...spans.map((s) => s.from)),
      };
    });
    expect(timing.count).toBeGreaterThan(100); // the typed characters alone are over 100
    expect(timing.length).toBeLessThanOrEqual(4500);
    errors.expectNone();
  });

  test("landing: sections rise in as they scroll into view; the board's scores count up", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    // After hydration, what is below the window waits hidden; nothing above it ever does.
    const cta = page.locator("main > section").last().locator("[data-reveal]");
    await expect(cta).toHaveAttribute("data-reveal", "wait");
    expect(await cta.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    await expect(page.locator("main > section").first().locator("[data-reveal]")).toHaveCount(0);

    const score = page.getByText(/ KUBE$/).first();
    const final = await score.textContent();
    await score.evaluate((element) => {
      const seen: string[] = [];
      Object.assign(window, { scores: seen });
      new MutationObserver(() => seen.push(element.textContent ?? "")).observe(element, {
        subtree: true,
        characterData: true,
        childList: true,
      });
    });
    await score.scrollIntoViewIfNeeded();
    const seen = () => page.evaluate(() => (window as unknown as { scores: string[] }).scores);
    // From 0 up to the real value, which the server's HTML had from the start.
    await expect.poll(async () => (await seen())[0]).toBe("0 KUBE");
    await expect.poll(async () => (await seen()).at(-1)).toBe(final);
    await expect(score).toHaveText(final!);

    await cta.scrollIntoViewIfNeeded();
    await expect(cta).toHaveAttribute("data-reveal", "run");
    await expect.poll(() => cta.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    errors.expectNone();
  });

  test("catalog: cards that stay slide to their places, the ones that come back fade in", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    // Animations at a tenth of their speed, so they are still running when looked at.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await page.goto("/courses");
    const cards = page.locator("main li[data-flip]");
    await expect(cards).toHaveCount(6);
    // What each running animation of a card does: "transform" (slides) or "opacity" (fades in).
    const flips = () =>
      page.evaluate(() =>
        document.getAnimations().flatMap((animation) => {
          const effect = animation.effect as KeyframeEffect;
          const card = effect.target as HTMLElement | null;
          if (!card?.dataset.flip) return [];
          return Object.keys(effect.getKeyframes()[0]!).filter((key) =>
            ["transform", "opacity"].includes(key),
          );
        }),
      );
    await click(page, page.getByRole("radio", { name: "Pro" }));
    await expect(cards).toHaveCount(5);
    expect(await flips()).toContain("transform");
    await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }).first());
    await expect(cards).toHaveCount(6);
    expect(await flips()).toContain("opacity");
    errors.expectNone();
  });

  test("dashboard: stats rise one after another, bars fill, the 3-month grid fades in by column", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await page.reload();
    // The CSS animations still playing on what matches `selector`: name, delay and
    // pseudo-element (a finished one with `both` stays in getAnimations(), holding its end).
    const running = (selector: string) =>
      page.evaluate(
        (selector) =>
          document.getAnimations().flatMap((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const target = effect.target as Element | null;
            if (!(animation instanceof CSSAnimation) || animation.playState !== "running")
              return [];
            if (!target?.matches(selector)) return [];
            const { delay } = effect.getTiming();
            return [{ name: animation.animationName, delay, on: effect.pseudoElement }];
          }),
        selector,
      );
    // The page streams: its skeleton first, then the content, whose entrances start as it shows.
    await expect(page.locator('[aria-labelledby="stats-title"]')).toBeVisible();
    const stats = await running('[aria-labelledby="stats-title"] [data-stagger] > *');
    expect(stats.map(({ name, delay }) => `${name} ${delay}`)).toEqual([
      "ks-up 0",
      "ks-up 60",
      "ks-up 120",
      "ks-up 180",
    ]);
    // The "continue" card: its bar fills, and one soft light passes over it after it appears.
    expect(await running('[aria-labelledby="continue-title"] [role="progressbar"] > *')).toEqual([
      { name: "ks-fill", delay: 0, on: null },
    ]);
    expect(await running('[aria-labelledby="continue-title"]')).toEqual([
      { name: "ks-sheen", delay: 320, on: "::after" },
    ]);
    const grid = page.getByRole("img", { name: /oydagi faollik/ });
    await grid.scrollIntoViewIfNeeded();
    const cells = await running('[aria-labelledby="activity-title"] [role="img"] > *');
    // One delay per week column (7 days), 40 ms apart: the 13 columns are in within 0.5 s.
    expect(cells).toHaveLength(91);
    expect([...new Set(cells.map(({ delay }) => delay))]).toEqual(
      Array.from({ length: 13 }, (_, week) => week * 40),
    );
    // At full speed it all ends in the design's state.
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    await expect
      .poll(() => running('[aria-labelledby="activity-title"] [role="img"] > *'))
      .toEqual([]);
    expect(
      await grid
        .locator("> *")
        .last()
        .evaluate((el) => getComputedStyle(el).opacity),
    ).toBe("1");
    errors.expectNone();
  });

  test("lesson: the check is drawn, the points pop in, and a finished course celebrates", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { role: "oxir", to: `${COURSE}/enforce-audit-warn-rejimlari` });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await click(page, page.getByRole("button", { name: "Darsni tugatdim" }));
    const dialog = page.getByRole("dialog", { name: "Tabriklaymiz, kursni tugatdingiz!" });
    await expect(dialog).toBeVisible();
    const names = () =>
      page.evaluate(() =>
        document.getAnimations().flatMap((animation) => {
          if (!(animation instanceof CSSAnimation) || animation.playState !== "running") return [];
          const effect = animation.effect as KeyframeEffect;
          return [`${animation.animationName}${effect.pseudoElement ?? ""}`];
        }),
      );
    const now = await names();
    // The sidebar's box beats and its check is drawn; the confetti flies; the points chip pops.
    expect(now).toContain("ks-bump");
    expect(now).toContain("ks-wipe::after");
    expect(now.filter((name) => name === "ks-confetti")).toHaveLength(28);
    await expect(page.getByText("+110 KUBE")).toBeVisible();
    // Then the certificate card rises in, after the burst has begun.
    await expect(dialog.getByRole("heading", { name: "Pod Security Standards" })).toBeVisible();
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    await expect.poll(() => moving(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: /^Keyingi:/ })).toBeFocused();
    errors.expectNone();
  });

  test("exam: the next question slides in from its side, the score counts, answers come one by one", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `${COURSE}/exam` });
    await click(page, page.locator("main form button"));
    const question = page.locator("h2#exam-question");
    const first = await question.innerText();
    // The first question comes with the page: it does not slide.
    expect(await runningAnimations(page)).not.toContain("ks-shift-in");

    // Animations at a tenth of their speed, so they are still running when looked at.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    // How far the question is from its place: > 0 coming from the right, < 0 from the left.
    const offset = () =>
      question.evaluate((h2) => new DOMMatrix(getComputedStyle(h2.parentElement!).transform).m41);
    await click(page, page.getByRole("radio", { name: "Namespace" }));
    await click(page, page.getByRole("button", { name: "Javobni tasdiqlash" }));
    await expect(question).not.toHaveText(first);
    expect(await runningAnimations(page)).toContain("ks-shift-in");
    expect(await offset()).toBeGreaterThan(0);
    await click(page, page.getByRole("button", { name: "Oldingi" }));
    await expect(question).toHaveText(first);
    expect(await offset()).toBeLessThan(0);

    // The result: the score's digits as they change, from the exam page on (a client navigation).
    await page.evaluate(() => {
      const seen: string[] = [];
      Object.assign(window, { scores: seen });
      new MutationObserver((records) => {
        for (const record of records) {
          const node = record.target;
          if (node.parentElement?.closest("section[aria-labelledby=result-title]"))
            seen.push(node.nodeValue ?? "");
        }
      }).observe(document.body, { subtree: true, characterData: true });
    });
    await click(page, page.getByRole("button", { name: "Yakunlash" }));
    await click(page, page.getByRole("button", { name: "Ha, yakunlash" }));
    await expect(page).toHaveURL(/\/exam\/result\?attempt=/);
    const review = page.getByRole("region", { name: "Javoblar tahlili" });
    await expect(review.locator("li")).toHaveCount(3);
    // Each answer rises, one stagger step after the one before; its verdict pops in after it.
    const timing = (selector: string, name: string) =>
      review.evaluate(
        (list, [selector, name]) =>
          document.getAnimations().flatMap((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const target = effect.target as Element | null;
            if (!(animation instanceof CSSAnimation) || animation.animationName !== name) return [];
            if (!target || !list.contains(target) || !target.matches(selector)) return [];
            return [Number(effect.getTiming().delay)];
          }),
        [selector, name] as const,
      );
    expect(await timing("li", "ks-up")).toEqual([0, 60, 120]);
    expect(await timing("li > :last-child", "ks-pop")).toEqual([200, 260, 320]);
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    const seen = () => page.evaluate(() => (window as unknown as { scores: string[] }).scores);
    // From 0 to the one correct answer.
    await expect.poll(async () => (await seen()).at(-1)).toBe("1");
    expect(await seen()).toContain("0");
    await expect(page.locator("main")).toContainText("1/3");
    await expect.poll(() => moving(page)).toEqual([]);
    errors.expectNone();
  });

  test("exam: in the last five minutes the timer pulses three times", async ({ page }) => {
    const errors = watchErrors(page);
    await page.clock.install();
    await signIn(page, { to: `${COURSE}/exam` });
    await click(page, page.locator("main form button"));
    const timer = page.getByRole("timer");
    await expect(timer).toContainText(/(30|29):\d\d/);
    expect(await runningAnimations(page)).not.toContain("ks-pulse");
    await page.clock.fastForward("25:30");
    await expect(timer).toContainText(/0[0-4]:\d\d/);
    expect(await runningAnimations(page)).toContain("ks-pulse");
    // Three pulses (4.2 s, in real time: the fake clock drives only the countdown), then still.
    await expect.poll(() => runningAnimations(page), { timeout: 8000 }).not.toContain("ks-pulse");
    errors.expectNone();
  });

  test("dev states page: the reduced switch shows the reduced variants", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/dev/states");
    await expect
      .poll(async () => Number(await page.getByTestId("twins").textContent()))
      .toBeGreaterThan(0);
    const pressed = page.locator('[data-state-cell="pressed"] button').first();
    const scale = () => pressed.evaluate((element) => getComputedStyle(element).scale);
    await expect.poll(scale).toBe("0.98");
    await click(page, page.getByRole("switch", { name: /Reduced motion/ }));
    await expect.poll(scale).toBe("1");
    errors.expectNone();
  });

  test("404: the terminal illustration floats once, then rests", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/sahifa-topilmadi");
    const terminal = page.locator("main pre").last();
    await expect(terminal).toContainText("NotFound");
    const float = () =>
      terminal.evaluate((element) =>
        element.getAnimations().map((animation) => {
          const name = (animation as CSSAnimation).animationName;
          return `${name} ${animation.effect?.getComputedTiming().iterations}`;
        }),
      );
    // One 5 s cycle (WCAG 2.2.2: no motion past 5 s that cannot be stopped), then still.
    expect(await float()).toEqual(["ks-float 1"]);
    await expect.poll(() => moving(page), { timeout: 8000 }).toEqual([]);
    errors.expectNone();
  });

  test("leaderboard: places rise in order, the learner's lights up, re-ranked places slide", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/ctf" });
    // Animations at a tenth of their speed, so they are still running when looked at.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await page.reload();
    const podium = page.getByRole("list", { name: "Eng yaxshi uchlik" });
    await expect(podium).toBeVisible();
    // The CSS animations on what matches `selector`: "name delay", in the page's order.
    const css = (selector: string) =>
      page.evaluate(
        (selector) =>
          document.getAnimations().flatMap((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const target = effect.target as Element | null;
            if (!(animation instanceof CSSAnimation) || !target?.matches(selector)) return [];
            const name = animation.animationName + (effect.pseudoElement ?? "");
            return [`${name} ${Number(effect.getTiming().delay)}`];
          }),
        selector,
      );
    // #1, #2, #3 one stagger step apart; the learner's (#3) lights up as it rises.
    expect(await css("ol[aria-label='Eng yaxshi uchlik'] > li")).toEqual([
      "ks-up 0",
      "ks-up 60",
      "ks-up 120",
      "ks-highlight::after 120",
    ]);
    expect(await css("table tbody > tr")).toEqual(["ks-up 0", "ks-up 60"]);

    // The month: the slides and fades of the places that changed (Web Animations, FLIP).
    const flips = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .flatMap((animation) => {
            if (animation instanceof CSSAnimation || animation instanceof CSSTransition) return [];
            const effect = animation.effect as KeyframeEffect;
            const flip = (effect.target as HTMLElement | null)?.dataset.flip;
            if (!flip) return [];
            const kind = "transform" in effect.getKeyframes()[0]! ? "slides" : "fades in";
            return [`${flip.startsWith("p:") ? "podium" : "row"} ${kind}`];
          })
          .sort(),
      );
    await click(page, page.getByRole("link", { name: "Oy" }));
    await expect(page.getByRole("region", { name: "Reyting jadvali" })).toContainText("Siz");
    // #1 and #2 swap on the podium, a newcomer takes #3; in the table, the learner arrives
    // above the row that was first.
    expect(await flips()).toEqual([
      "podium fades in",
      "podium slides",
      "podium slides",
      "row fades in",
      "row slides",
    ]);
    // The learner's row lights up as it comes.
    expect(await css("table tbody > tr > td")).toContain("ks-highlight::after 0");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    await expect.poll(() => moving(page)).toEqual([]);
    errors.expectNone();
  });

  test("notifications and settings: new ones slide in, the bell's dot fades, a save says so", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/settings" });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await click(page, page.getByRole("button", { name: "Saqlash" }));
    await expect(page.getByRole("status").filter({ hasText: "Saqlandi" })).toBeVisible();
    // The note fades in and its ✓ pops.
    expect(await runningAnimations(page)).toEqual(expect.arrayContaining(["ks-fade-in", "ks-pop"]));

    await page.goto("/notifications");
    const list = page.getByRole("region", { name: "Bildirishnomalar roʻyxati" });
    await expect(list).toBeVisible();
    // The two unread ones, one stagger step apart; the read ones do not move.
    const slides = () =>
      list.evaluate((section) =>
        [...section.querySelectorAll("li")].map((li) =>
          li
            .getAnimations()
            .filter((animation) => animation instanceof CSSAnimation)
            .map(
              (animation) =>
                `${(animation as CSSAnimation).animationName} ${Number(animation.effect!.getTiming().delay)}`,
            )
            .join(),
        ),
      );
    expect(await slides()).toEqual(["ks-shift-in 0", "ks-shift-in 60", "", ""]);
    const dot = page
      .getByRole("banner")
      .getByRole("link", { name: "Bildirishnomalar" })
      .locator("span");
    await click(page, page.getByRole("button", { name: /Hammasini/ }));
    // All read: the bell's dot fades out, then it is gone.
    await expect
      .poll(() =>
        dot.evaluate((element) =>
          element.getAnimations().map((a) => (a as CSSAnimation).animationName),
        ),
      )
      .toEqual(["ks-fade-out"]);
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 });
    await expect(dot).toHaveCount(0);
    errors.expectNone();
  });

  test("lab: steps spin and fill, the dot pulses while connecting, a failed check shakes", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `${COURSE}/lab/pod-security-03?labSeconds=302` });
    // The last five minutes: the pill with the minutes pulses.
    await expect(page.getByRole("region", { name: "Sessiya tugayapti" })).toBeVisible();
    expect(await runningAnimations(page)).toContain("ks-pulse");
    await click(page, page.getByRole("button", { name: "Uzaytirish (+15 daq)" }));
    // Its toast, over the header's buttons, leaves with the warning.
    await expect(
      page.getByRole("region", { name: /Bildirishnomalar/ }).getByText("Sessiya tugayapti"),
    ).toHaveCount(0);

    await click(page, page.getByRole("button", { name: "Qayta boshlash" }));
    const provisioning = page.getByRole("region", { name: "Muhit tayyorlanmoqda…" });
    await expect(provisioning).toBeVisible();
    const now = await runningAnimations(page);
    expect(now).toContain("ks-spin"); // the step under way
    expect(now).toContain("ks-pulse"); // the header's dot: connecting
    await expect(provisioning).toBeHidden();

    // CSS at a tenth of its speed, so the one shake is still running when looked at.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
    await click(page, page.getByRole("button", { name: "Tekshirish" }));
    await expect(page.getByRole("region", { name: "0 / 3 shart bajarildi" })).toBeVisible();
    expect(await runningAnimations(page)).toContain("ks-shake");
    errors.expectNone();
  });
});

test("dashboard: with reduced motion everything is in its final state from the start", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await signIn(page);
  await expect(page.getByRole("img", { name: /oydagi faollik/ })).toBeVisible();
  expect(await moving(page)).toEqual([]);
  // No light over the "continue" card either.
  expect(
    await page
      .locator('[aria-labelledby="continue-title"]')
      .evaluate((el) => getComputedStyle(el, "::after").content),
  ).toBe("none");
  errors.expectNone();
});

test("articles and docs: a reading bar fills as the reader gets to the end", async ({ page }) => {
  const errors = watchErrors(page);
  for (const path of [
    "/articles/klasterdagi-5-ta-xato-sozlama",
    "/docs/kubernetes-asoslari/pod-nima",
  ]) {
    await page.goto(path);
    const bar = page.locator("main div[aria-hidden].bg-gradient-cta");
    await expect(bar).toHaveCSS("transform", "matrix(0, 0, 0, 1, 0, 0)");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(bar).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  }
  errors.expectNone();
});

test("empty results offer a way back: clearing the article search", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/articles");
  const cards = page.locator('main ul a[href^="/articles/"]');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  await page.getByRole("searchbox", { name: "Maqola qidirish" }).fill("hech-qanday-maqola");
  await expect(page.getByText("Hech narsa topilmadi")).toBeVisible();
  await click(page, page.getByRole("button", { name: "Filtrlarni tozalash" }));
  await expect(cards).toHaveCount(count);
  await expect(page.getByRole("searchbox", { name: "Maqola qidirish" })).toHaveValue("");
  errors.expectNone();
});

test("articles: a comment from a signed-in reader", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page, { to: "/articles/klasterdagi-5-ta-xato-sozlama" });
  await page.getByRole("textbox").fill("Foydali maqola");
  await click(page, page.locator("form").getByRole("button"));
  await expect(page.locator("main li", { hasText: "Foydali maqola" })).toBeVisible();
  errors.expectNone();
});

test("dev states page: the forced states use the real hover, focus and pressed styles", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/dev/states");
  await expect
    .poll(async () => Number(await page.getByTestId("twins").textContent()))
    .toBeGreaterThan(0);
  // The first matrix is the gradient button.
  const button = (state: string) => page.locator(`[data-state-cell="${state}"] button`).first();
  const style = (state: string, property: string) =>
    button(state).evaluate(
      (element, property) => getComputedStyle(element).getPropertyValue(property),
      property,
    );
  // The rules arrive after the first paint: each cell eases into its state (120 ms).
  await expect.poll(() => style("hover", "filter")).toBe("brightness(1.12)");
  await expect.poll(() => style("pressed", "filter")).toBe("brightness(0.9)");
  expect(await style("rest", "filter")).toBe("none");
  expect(await style("focus-visible", "outline-style")).toBe("solid");
  await expect(button("disabled")).toBeDisabled();
  await expect(button("loading")).toHaveAttribute("aria-busy", "true");
  errors.expectNone();
});

test("pricing FAQ opens; unknown route shows the designed 404", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/pricing");
  const summary = page.locator("summary").first();
  await click(page, summary);
  await expect(summary.locator("xpath=..")).toHaveAttribute("open", "");

  const response = await page.goto("/sahifa-topilmadi");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Bu sahifa klasterda topilmadi");
  // Reduced motion: the illustration stands still.
  await expect.poll(() => moving(page)).toEqual([]);
  await click(page, page.getByRole("link", { name: "Bosh sahifaga qaytish" }));
  await expect(page).toHaveURL(/\/$/);
  errors.expectNone();
});

test.describe("390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("course page: a start bar comes up once the header is gone, and goes at the card's button", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto("/courses/pod-security-standards");
    const bar = page.locator('[role="region"][aria-label="Kursni boshlash"]');
    await expect(bar).toHaveAttribute("data-state", "closed");
    await expect(bar).toBeHidden();
    await page
      .locator("#course-hero")
      .evaluate((hero) => window.scrollBy(0, hero.getBoundingClientRect().bottom + 10));
    await expect(bar).toHaveAttribute("data-state", "open");
    await expect(bar.getByRole("button", { name: "Kursga yozilish" })).toBeVisible();
    // The course card's own button at the end of the page: one button on screen, never two.
    await page.locator("#course-start").scrollIntoViewIfNeeded();
    await expect(bar).toHaveAttribute("data-state", "closed");
    await expect(bar).toBeHidden();
    errors.expectNone();
  });

  test("header menu navigates on mobile", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await click(page, page.getByRole("button", { name: "Amaliyot" }));
    const item = page.getByRole("menuitem").first();
    await expect(item).toBeVisible();
    await click(page, item);
    await expect(page).not.toHaveURL(/\/$/);
    errors.expectNone();
  });

  test("a dialog is a bottom sheet with full-width buttons", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `${COURSE}/lab/pod-security-03` });
    const stop = page.getByRole("button", { name: "Labni toʻxtatish" });
    await click(page, stop);
    const sheet = await page.getByRole("dialog").boundingBox();
    expect(sheet!.y + sheet!.height).toBeCloseTo(844, 0);
    expect(sheet!.width).toBe(390);
    const cancel = await page.getByRole("button", { name: "Bekor qilish" }).boundingBox();
    expect(cancel!.width).toBeCloseTo(390 - 36, 0);
    expect(cancel!.height).toBeGreaterThanOrEqual(48);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(stop).toBeFocused();
    errors.expectNone();
  });

  test("dashboard: the 3-month grid shows a tooltip per day and links to the year", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page);
    const card = page.locator('[aria-labelledby="activity-title"]');
    await expect(card.getByText("Kam")).toBeVisible();
    await expect(card.getByText("Du", { exact: true })).toBeVisible();
    await card.locator("[data-cell]").nth(10).hover();
    await expect(page.getByRole("tooltip")).toHaveText(/^\d+ ta faollik · \d{2}\.\d{2}\.\d{4}$/);
    await expect(card.getByRole("link", { name: /Toʻliq yillik faollik/ })).toHaveAttribute(
      "href",
      "/profile",
    );
    errors.expectNone();
  });

  test("dashboard tabs and the month chip", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page);
    const done = page.getByRole("tab", { name: /^TUGATILGAN/ });
    await click(page, done);
    await expect(done).toHaveAttribute("aria-selected", "true");
    errors.expectNone();
  });
});

// ---- Classrooms ------------------------------------------------------------------------------

test.describe("classrooms", () => {
  test("my classes: active and archive, join by code, create a class", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/classes" });
    await expect(page.getByRole("heading", { name: "Sinfxonalarim", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Kiberxavfsizlik asoslari/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Faol \(2\)/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // The live banner of the lesson on air.
    await expect(page.getByText("Tarmoq hujumlari va himoyasi")).toBeVisible();
    await click(page, page.getByRole("link", { name: "Arxiv (0)" }));
    await expect(page.getByText("Arxiv boʻsh")).toBeVisible();

    await page.goto("/classes");
    await page.getByLabel("Sinf kodi").fill("join-2345");
    await click(page, page.getByRole("button", { name: "Qoʻshilish" }));
    await expect(page).toHaveURL(new RegExp(`/classes/${CLASS_NEW}$`));
    await expect(
      page.getByRole("heading", { name: "Linux va tarmoq xavfsizligi", level: 1 }),
    ).toBeVisible();

    await page.goto("/classes");
    await click(page, page.getByRole("button", { name: /sinf yaratish/ }));
    await page.getByLabel("Sinf nomi").fill("Yangi sinf");
    await click(page, page.getByRole("button", { name: "Yaratish" }));
    await expect(page.getByRole("heading", { name: "Yangi sinf", level: 1 })).toBeVisible();
    errors.expectNone();
  });

  test("a wrong code says so; the invite link shows the class first", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/classes" });
    await page.getByLabel("Sinf kodi").fill("WRONG234");
    await click(page, page.getByRole("button", { name: "Qoʻshilish" }));
    await expect(page.getByRole("alert")).toBeVisible();

    await page.goto(`/join/${JOIN_CODE}`);
    await expect(
      page.getByRole("heading", { name: "Linux va tarmoq xavfsizligi", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("18 talaba")).toBeVisible();
    await click(page, page.getByRole("button", { name: "Qoʻshilish" }));
    await expect(page).toHaveURL(new RegExp(`/classes/${CLASS_NEW}$`));
    // Opening the link again: already a member.
    await page.goto(`/join/${JOIN_CODE}`);
    await expect(page.getByRole("link", { name: "Sinfni ochish" })).toBeVisible();
    errors.expectNone();
  });

  test("a signed-out visitor of an invite link signs in and comes back", async ({ page }) => {
    await signInAs(page, "aziza.taklif@example.test");
    await page.goto(`/join/${JOIN_CODE}`);
    await expect(page).toHaveURL(new RegExp(`/join/${JOIN_CODE}$`));
  });

  test("student view: feed with the live lesson, assignments with status, members", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `/classes/${CLASS_STUDENT}` });
    await expect(
      page.getByRole("heading", { name: "Kiberxavfsizlik asoslari", level: 1 }),
    ).toBeVisible();
    // The feed merges the announcement, the assignment posts and the class's live lessons.
    await expect(
      page.getByText("Bu haftada tarmoq xavfsizligi mavzusini boshlaymiz."),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Efirga qoʻshilish" }).first()).toBeVisible();
    await expect(page.getByText("Yaqin muddatlar")).toBeVisible();
    await click(page, page.getByRole("link", { name: "Topshiriqlar" }));
    await expect(page).toHaveURL(/tab=assignments$/);
    await expect(page.getByText("nmap bilan tarmoqni tahlil qilish").first()).toBeVisible();
    await expect(page.getByText("Kutilmoqda").first()).toBeVisible();
    await expect(page.getByText("Bajarildi")).toBeVisible();
    await click(page, page.getByRole("link", { name: "Jonli darslar", exact: true }).last());
    await expect(page.getByRole("link", { name: "Efirga qoʻshilish" })).toBeVisible();
    await click(page, page.getByRole("link", { name: "Baholarim" }));
    await expect(page.getByText("40%")).toBeVisible();
    await click(page, page.getByRole("link", { name: "Aʼzolar" }));
    await expect(page.getByText("Bobur Aliyev")).toBeVisible();
    errors.expectNone();
  });

  test("a co-teacher cannot change roles or archive the class", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `/classes/${CLASS_CO}` });
    await expect(page.getByRole("heading", { name: "Baholar jurnali" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sinfni arxivlash" })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: /^Rol:/ })).toHaveCount(0);
    errors.expectNone();
  });

  test("teacher view: gradebook search and filter, CSV, assignment, announcement, code, roster", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: `/classes/${CLASS_TEACHER}` });
    await expect(page.getByText("TALABALAR", { exact: true })).toBeVisible();
    const book = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Baholar jurnali" }) });
    await expect(book.getByRole("row")).toHaveCount(6);
    await book.getByRole("searchbox", { name: "Talaba qidirish" }).fill("dilno");
    await expect(book.getByRole("row")).toHaveCount(2);
    await book.getByRole("searchbox", { name: "Talaba qidirish" }).fill("");
    await click(page, book.getByRole("radio", { name: "Kechikkanlar" }));
    await expect(book.getByRole("row").nth(1)).toContainText("Kechikdi");
    await click(page, book.getByRole("radio", { name: "Barchasi" }));

    // The CSV is the API's, streamed with the server-side token.
    const csv = await page.request.get(`/classes/${CLASS_TEACHER}/gradebook.csv`);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect(await csv.text()).toContain("Bobur Aliyev");

    // Announcement.
    await page.getByLabel("Eʼlon matni").fill("Ertaga test bo‘ladi");
    await click(page, page.getByRole("button", { name: "Eʼlon qilish" }));
    await expect(page.getByLabel("Eʼlon matni")).toHaveValue("");

    // Assignment: a lesson picked from the catalog.
    // Kind, course, lesson: the second select is the course.
    await page.locator("form select").nth(1).selectOption({ label: "Pod Security Standards" });
    await expect(page.getByLabel("Dars tanlang")).toBeEnabled();
    await page.getByLabel("Muddat").fill("2026-12-30T18:00");
    await click(page, page.getByRole("button", { name: "Topshiriqni yuborish" }));
    await expect(page.getByText("Topshiriq yuborildi").first()).toBeVisible();

    // Join code: rotate gives a new one.
    const code = page.getByTestId("join-code");
    const before = await code.textContent();
    await click(page, page.getByRole("button", { name: "Kodni yangilash" }));
    await expect(code).not.toHaveText(before ?? "");

    // Roster: remove a student after asking.
    const roster = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: /Aʼzolar \(6\)/ }) });
    await click(page, roster.getByRole("button", { name: "Chiqarish" }).first());
    await click(page, page.getByRole("dialog").getByRole("button", { name: "Chiqarish" }));
    await expect(page.getByRole("heading", { name: /Aʼzolar \(5\)/ })).toBeVisible();
    errors.expectNone();
  });
});

// ---- Live lessons ----------------------------------------------------------------------------

test.describe("live lessons", () => {
  test("schedule: on air now, upcoming by day, reminder toggle, recordings", async ({ page }) => {
    const errors = watchErrors(page);
    await signIn(page, { to: "/live" });
    await expect(page.getByText("HOZIR EFIRDA")).toBeVisible();
    await expect(page.getByText("42 tomoshabin")).toBeVisible();
    await expect(page.getByText("Vaqtlar Toshkent vaqti boʻyicha (UTC+5)")).toBeVisible();
    await expect(page.getByRole("heading", { name: /BUGUN/ })).toBeVisible();
    await expect(
      page.getByText("Konteyner image xavfsizligi: Trivy bilan skanerlash"),
    ).toBeVisible();
    // A lesson for another class is not offered to a learner who is not in it.
    await expect(page.getByText("Faqat sinf aʼzolari uchun dars")).toHaveCount(0);

    const soon = page.getByRole("listitem").filter({ hasText: "Konteyner image xavfsizligi" });
    await click(page, soon.getByRole("button", { name: "Eslatma qoʻyish" }));
    await expect(soon.getByRole("button", { name: "Eslatma qoʻyildi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.reload();
    await expect(
      page
        .getByRole("listitem")
        .filter({ hasText: "Konteyner image xavfsizligi" })
        .getByRole("button", { name: "Eslatma qoʻyildi" }),
    ).toBeVisible();

    await click(page, page.getByRole("link", { name: "Yozuvlar" }));
    await expect(page.getByText("RBAC: rollar va ruxsatlar")).toBeVisible();
    errors.expectNone();
  });

  test("a teacher plans a lesson from the schedule", async ({ page }) => {
    await signIn(page, { to: "/live" });
    await page.getByLabel("Dars nomi").fill("Yangi jonli dars");
    await page.getByLabel("Boshlanish vaqti").fill("2027-01-20T18:00");
    await click(page, page.getByRole("button", { name: "Rejalashtirish" }));
    await expect(page.getByText("Dars rejalashtirildi", { exact: true }).first()).toBeVisible();
  });

  test("on air: player, chat, pinned message, a question that waits, reconnecting", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const chat = await fakeChat(page, { closeFirst: true });
    await signIn(page, { to: `/live/${LESSON.onAir}` });
    await expect(
      page.getByRole("heading", { name: "Tarmoq hujumlari va himoyasi", level: 1 }),
    ).toBeVisible();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toBeVisible();
    await expect(page.getByText("JONLI", { exact: true })).toBeVisible();
    await expect(page.getByText("42 tomoshabin")).toBeVisible();
    await expect(page.getByText("Savollaringizni «Savollar» bo'limiga yozing.")).toBeVisible();
    await expect(page.getByText("Endi Wireshark'da trafikni ko'ramiz.")).toBeVisible();

    // The server drops the socket (1001): a fresh ticket, a new welcome.
    await expect.poll(() => chat.connections(), { timeout: 15_000 }).toBe(2);
    await expect(page.getByText("Endi Wireshark'da trafikni ko'ramiz.")).toBeVisible();

    const input = page.getByLabel("Xabar", { exact: true });
    await input.fill("Salom, savolim bor");
    await input.press("Enter");
    await expect(page.getByText("Salom, savolim bor")).toHaveCount(1);
    expect(chat.received).toContainEqual(
      expect.objectContaining({ type: "send", text: "Salom, savolim bor" }),
    );

    await click(page, page.getByRole("tab", { name: /Savollar \(1\)/ }));
    await expect(page.getByText("MITM hujumida HTTPS to'liq himoya qiladimi?")).toBeVisible();
    await page.getByPlaceholder("Savolingizni yozing…").fill("NetworkPolicy nima?");
    await click(page, page.getByRole("button", { name: "Savol", exact: true }));
    await expect(page.getByText("Kutilmoqda")).toBeVisible();
    await expect(page.getByText(/tasdiqlagach hammaga koʻrinadi/)).toBeVisible();
    errors.expectNone();
  });

  test("states: countdown with reminder, waiting for the teacher, recording being prepared, recording", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const chat = await fakeChat(page, { state: "scheduled" });
    await signIn(page, { to: `/live/${LESSON.soon}` });
    await expect(page.getByText("Dars boshlanishiga")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText(/\d+:\d{2}:\d{2}/);
    await click(
      page,
      page.getByRole("main").getByRole("button", { name: "Eslatma qoʻyish" }).first(),
    );
    await expect(page.getByRole("button", { name: "Eslatma qoʻyildi" }).first()).toBeVisible();

    await page.goto(`/live/${LESSON.waiting}`);
    await expect(page.getByText("Oʻqituvchi efirni boshlashini kutyapmiz…")).toBeVisible();

    chat.server.state = "ended";
    await page.goto(`/live/${LESSON.ended}`);
    await expect(page.getByText("Dars yakunlandi")).toBeVisible();
    await expect(page.getByText(/Yozuv tayyorlanmoqda/)).toBeVisible();

    chat.server.state = "recording_ready";
    await page.goto(`/live/${LESSON.recording}`);
    await expect(
      page.locator('iframe[src*="youtube-nocookie.com/embed/abcDEF12345"]'),
    ).toBeVisible();
    errors.expectNone();
  });

  test("a class-only lesson asks to join the class", async ({ page }) => {
    await fakeChat(page);
    await signIn(page, { to: `/live/${LESSON.classOnly}` });
    await expect(page.getByText("Bu dars faqat sinf aʼzolari uchun")).toBeVisible();
    await expect(page.getByRole("link", { name: "Sinfga qoʻshilish" })).toBeVisible();
  });

  test("signed out: a public lesson is watched, the chat only read", async ({ page }) => {
    const errors = watchErrors(page);
    await fakeChat(page, { canPost: false });
    await page.goto(`/live/${LESSON.onAir}`);
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toBeVisible();
    await expect(page.getByText("Endi Wireshark'da trafikni ko'ramiz.")).toBeVisible();
    await expect(page.getByLabel("Xabar", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Kirish" }).last()).toBeVisible();
    // The signed-out schedule is public, too.
    await page.goto("/live");
    await expect(page.getByText("HOZIR EFIRDA")).toBeVisible();
    await page.goto(`/live/${LESSON.classOnly}`);
    await expect(page.getByText("Bu darsni koʻrish uchun kiring")).toBeVisible();
    errors.expectNone();
  });

  test("studio: the key stays hidden until asked, is never in the page or storage, rotating asks first", async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await fakeChat(page, { state: "scheduled" });
    await signIn(page, { to: `/live/${LESSON.mineYoutube}/studio` });
    await expect(page.getByRole("heading", { name: "Efir studiyasi", level: 1 })).toBeVisible();
    await expect(page.getByTestId("ingest-server")).toHaveText(
      "rtmps://live.example.test:443/live/",
    );
    const key = page.getByTestId("stream-key");
    await expect(key).not.toContainText("sk_test");
    expect(await page.content()).not.toContain("sk_test");

    await click(page, page.getByRole("button", { name: "Kalitni koʻrsatish" }));
    await expect(key).toContainText("sk_test_");
    const stored = await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, document.cookie]),
    );
    expect(stored).not.toContain("sk_test");
    await click(page, page.getByRole("button", { name: "Kalitni yashirish" }));
    await expect(key).not.toContainText("sk_test");

    await click(page, page.getByRole("button", { name: "Kalitni yangilash" }));
    await expect(page.getByRole("dialog")).toContainText("Kalit yangilansinmi?");
    await click(page, page.getByRole("dialog").getByRole("button", { name: "Kalitni yangilash" }));
    await expect(key).toContainText("sk_test_");

    // Settings and going on air.
    await click(page, page.getByRole("switch", { name: "Yozib olish" }));
    await expect(page.getByRole("switch", { name: "Yozib olish" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await click(page, page.getByRole("button", { name: "Efirni boshlash" }));
    await expect(page.getByText("EFIRDA", { exact: true })).toBeVisible();
    await click(page, page.getByRole("button", { name: "Efirni tugatish" }));
    await click(page, page.getByRole("dialog").getByRole("button", { name: "Efirni tugatish" }));
    await expect(page.getByText("TUGAGAN", { exact: true })).toBeVisible();
    errors.expectNone();
  });

  test("studio of a BigBlueButton lesson joins as the moderator; a learner who is not its teacher is sent to the lesson", async ({
    page,
  }) => {
    await fakeChat(page, { state: "scheduled" });
    await signIn(page, { to: `/live/${LESSON.mineBbb}/studio` });
    await expect(page.getByRole("button", { name: "Moderator sifatida qoʻshilish" })).toBeVisible();
    await expect(page.getByTestId("stream-key")).toHaveCount(0);
    await page.goto(`/live/${LESSON.soon}/studio`);
    await expect(page).toHaveURL(new RegExp(`/live/${LESSON.soon}$`));
  });
});

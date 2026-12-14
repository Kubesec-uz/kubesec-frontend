import { expect, test } from "@playwright/test";
import { HAS_HLS } from "./env";
import { click, watchErrors } from "./helpers";

/** Key learner flows, clicked with the real mouse. Mock data only: each test starts fresh. */

test("home: header menu, catalogue tabs and the quiz", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");

  await click(page, page.getByRole("tab", { name: "Kasb treklari" }));
  await expect(page.getByRole("tab", { name: "Kasb treklari" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  const baseline = page.getByRole("radio", { name: "baseline" }).first();
  await click(page, baseline);
  await expect(baseline).toHaveAttribute("aria-checked", "true");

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
  await click(page, page.getByRole("checkbox", { name: "Boshlangʻich" }));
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

test("checkout: period and payment method radios", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/checkout");
  await expect(page.getByText("Pro · oylik")).toBeVisible();

  const yearly = page.getByRole("radio", { name: /Yillik/ });
  await click(page, yearly);
  await expect(yearly).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Pro · yillik")).toBeVisible();

  const clickPay = page.getByRole("radio", { name: /Click/ });
  await click(page, clickPay);
  await expect(clickPay).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radio", { name: /Payme/ })).toHaveAttribute("aria-checked", "false");
  errors.expectNone();
});

test("lesson: player controls", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/pod-security-standards/privileged-baseline-restricted");

  const speed = page.getByRole("button", { name: /^Tezlik / });
  await click(page, speed);
  await expect(speed).not.toHaveAccessibleName("Tezlik 1x");

  const captions = page.getByRole("button", { name: "Subtitrlar CC" });
  const pressed = await captions.getAttribute("aria-pressed");
  await click(page, captions);
  await expect(captions).not.toHaveAttribute("aria-pressed", pressed ?? "");

  if (HAS_HLS && (await page.locator("video").count()) > 0) {
    // The build points NEXT_PUBLIC_LESSON_HLS_URL at the local dev stream (README).
    await click(page, page.getByRole("button", { name: "Ijro etish" }));
    await expect
      .poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime), {
        timeout: 10_000,
      })
      .toBeGreaterThan(0);
  }
  errors.expectNone();
});

test("lab: terminal, check, hint and the stop dialog", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/pod-security-standards/lab/pod-security-03");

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

  await click(page, page.getByRole("button", { name: "Tekshirish" }));
  await expect(page.getByRole("status").filter({ hasText: "✓" })).toContainText(
    "Barcha tekshiruvlar oʻtdi",
  );

  await click(page, page.getByRole("button", { name: "Labni toʻxtatish" }));
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Labni toʻxtatasizmi?");
  await click(page, dialog.getByRole("button", { name: "Bekor qilish" }));
  await expect(dialog).toHaveCount(0);
  errors.expectNone();
});

test("exam: answer, go back, terminals, finish and the result page", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/learn/pod-security-standards/exam");
  const question = page.locator("h2#exam-question");
  const first = await question.innerText();

  const baseline = page.getByRole("radio", { name: "baseline" });
  await click(page, baseline);
  await expect(baseline).toHaveAttribute("aria-checked", "true");
  await click(page, page.getByRole("button", { name: "Javobni tasdiqlash" }));
  await expect(question).not.toHaveText(first);

  await click(page, page.getByRole("button", { name: "Oldingi" }));
  await expect(question).toHaveText(first);
  await expect(baseline).toHaveAttribute("aria-checked", "true");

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
  await expect(page.getByRole("dialog")).toBeVisible();
  await click(page, page.getByRole("link", { name: "Ha, yakunlash" }));
  await expect(page).toHaveURL(/\/exam\/result$/);
  errors.expectNone();
});

test("playgrounds: category, search, sort, pages and cluster size", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/play");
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

  await page.goto("/profile");
  await click(page, page.getByRole("tab", { name: "YUTUQLAR" }));
  await expect(selected).toHaveText("YUTUQLAR");

  await page.goto("/ctf/competitions");
  await click(page, page.getByRole("tab", { name: "REYTING" }));
  await expect(selected).toHaveText("REYTING");
  const month = page.getByRole("radio", { name: "Oy" });
  await click(page, month);
  await expect(month).toHaveAttribute("aria-checked", "true");

  await page.goto("/community");
  await click(page, page.getByRole("tab", { name: "Forum" }));
  await expect(selected).toHaveText("Forum");
  await expect(page.getByRole("tabpanel")).toContainText("NetworkPolicy");
  errors.expectNone();
});

test.describe("clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("certificates: copy link", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/profile/certificates");
    await click(page, page.getByRole("button", { name: "Havolani nusxalash" }));
    await expect(page.locator("main [role=status]")).not.toBeEmpty();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("/verify/");
    errors.expectNone();
  });
});

test("settings and notifications", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/settings");
  const events = page.getByRole("switch", { name: "Hamjamiyat tadbirlari" });
  const before = await events.getAttribute("aria-checked");
  await click(page, events);
  await expect(events).not.toHaveAttribute("aria-checked", before ?? "");

  await click(page, page.getByRole("button", { name: "Oʻchirish" }));
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/notifications");
  const markAll = page.getByRole("button", { name: /Hammasini/ });
  await click(page, markAll);
  await expect(markAll).toBeDisabled();
  await expect(page.locator("main li[class*=bg-accent-soft]")).toHaveCount(0);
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
  await click(page, page.getByRole("link", { name: "Bosh sahifaga qaytish" }));
  await expect(page).toHaveURL(/\/$/);
  errors.expectNone();
});

test.describe("390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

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

  test("dashboard tabs and the month chip", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/learn");
    const done = page.getByRole("tab", { name: /^TUGATILGAN/ });
    await click(page, done);
    await expect(done).toHaveAttribute("aria-selected", "true");
    errors.expectNone();
  });
});

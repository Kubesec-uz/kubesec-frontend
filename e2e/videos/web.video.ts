import { expect, type Page } from "@playwright/test";
import { signIn } from "../tests/helpers.ts";
import { hover, keep, pause, press, scrollDown, test } from "./record.ts";

/** The learner's videos, against the fixture API (the same servers as the browser suite). */

const COURSE = "/learn/pod-security-standards";
const LAB = `${COURSE}/lab/pod-security-03`;

test("landing hero, then the sections as they scroll in", async ({ page }) => {
  await page.goto("/");
  // The hero's sequence: the entrance, then the terminal demo (the last line at 7.6 s, the
  // floating cards after it).
  await pause(page, 9500);
  await scrollDown(page, { every: 160 });
  await pause(page, 1500);
  await keep(page, "landing-hero");
});

test("course, lesson, complete, points", async ({ page }) => {
  await signIn(page, { to: "/courses/pod-security-standards" });
  await pause(page, 1500);
  // Optimistic: the toast at once, then the course opens where the learner is: a text lesson.
  await press(page, page.getByRole("button", { name: "Kursga yozilish" }));
  await page.waitForURL(/\/learn\/pod-security-standards\/.+/);
  await pause(page, 2000);
  await completeLesson(page);
  // A video lesson of another module, from the course's sidebar.
  await press(page, page.getByRole("button", { name: /3\. Pod Security Admission/ }));
  await pause(page, 800);
  await press(page, page.getByRole("link", { name: /privileged, baseline, restricted/ }));
  await page.waitForURL(/privileged-baseline-restricted$/);
  await pause(page, 1500);
  await completeLesson(page);
  // The dashboard: the stats rise, the bars fill, the month grid fades in.
  await press(page, page.getByRole("link", { name: /Kabinet/ }));
  await page.waitForURL(/\/learn$/);
  await pause(page, 3000);
  await scrollDown(page, { max: 900 });
  await pause(page, 1500);
  await keep(page, "course-lesson-points");
});

test("the last lesson finishes the course: points, confetti, the certificate", async ({ page }) => {
  await signIn(page, { role: "oxir", to: `${COURSE}/enforce-audit-warn-rejimlari` });
  await pause(page, 1500);
  await press(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  const dialog = page.getByRole("dialog", { name: "Tabriklaymiz, kursni tugatdingiz!" });
  await expect(dialog).toBeVisible();
  await pause(page, 3500);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await pause(page, 1500);
  await keep(page, "course-finished");
});

test("lab states with the mock session", async ({ page }) => {
  await signIn(page, { to: `${LAB}?labSeconds=1800` });
  const status = page.getByRole("banner").getByRole("status");
  await expect(status).toHaveText("klaster tayyor");
  await pause(page, 1500);

  // A new environment: the steps, then an empty shell.
  await press(page, page.getByRole("button", { name: "Qayta boshlash" }));
  await expect(page.getByRole("region", { name: "Muhit tayyorlanmoqda…" })).toBeHidden({
    timeout: 20_000,
  });
  await pause(page, 1000);

  // A check before anything ran: it fails, says which steps, and the hint opens.
  await press(page, page.getByRole("button", { name: "Tekshirish" }));
  const failed = page.getByRole("region", { name: "0 / 3 shart bajarildi" });
  await expect(failed).toBeVisible();
  await pause(page, 2000);
  await press(page, failed.getByRole("button", { name: "Maslahatlar" }));
  await pause(page, 1500);

  // The three commands, and the check again: passed.
  const terminal = page.getByRole("region", { name: "Lab terminali" });
  await press(page, terminal);
  for (const command of [
    "kubectl get ns team-a --show-labels",
    "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted",
    "kubectl apply -f privileged-pod.yaml -n team-a",
  ]) {
    await page.keyboard.type(command, { delay: 25 });
    await page.keyboard.press("Enter");
    await pause(page, 500);
  }
  await press(page, failed.getByRole("button", { name: "Qayta tekshirish" }));
  await expect(page.getByText("✓ Barcha tekshiruvlar oʻtdi. Lab yakunlandi.")).toBeVisible();
  await pause(page, 2500);

  // The network drops and comes back.
  await page.context().setOffline(true);
  await expect(page.getByText("Qayta ulanmoqda… (1/5)")).toBeVisible();
  await pause(page, 2500);
  await page.context().setOffline(false);
  await expect(status).toHaveText("klaster tayyor");
  await pause(page, 1500);

  // The last five minutes, and extending the session.
  await page.goto(`${LAB}?labSeconds=302`);
  const warning = page.getByRole("region", { name: "Sessiya tugayapti" });
  await expect(warning).toBeVisible();
  await pause(page, 2500);
  await press(page, warning.getByRole("button", { name: "Uzaytirish (+15 daq)" }));
  await pause(page, 1500);

  // Time is up: the environment is gone; a new one can start.
  await page.goto(`${LAB}?labSeconds=4`);
  const ended = page.getByRole("region", { name: "Sessiya yakunlandi" });
  await expect(ended).toBeVisible({ timeout: 15_000 });
  await pause(page, 2000);
  await press(page, ended.getByRole("button", { name: "Qayta boshlash" }));
  await expect(page.getByRole("region", { name: "Muhit tayyorlanmoqda…" })).toBeVisible();
  await pause(page, 4000);
  await keep(page, "lab-states");
});

test("every kind of overlay opens and closes", async ({ page }) => {
  await page.goto("/dev/states#overlays");
  await pause(page, 1200);
  const overlays = page.locator("#overlays");

  // A dangerous dialog: focus on "Bekor qilish"; a click beside it does not close it.
  await press(page, overlays.getByRole("button", { name: "Labni toʻxtatish" }));
  const dialog = page.getByRole("dialog");
  await pause(page, 1200);
  await press(page, dialog.getByRole("button", { name: "Bekor qilish" }));
  await pause(page, 900);

  // A dialog opened from a menu item; Esc closes it.
  await press(page, overlays.getByRole("button", { name: "Amallar" }));
  await pause(page, 700);
  await press(page, page.getByRole("menuitem", { name: "Oʻchirish…" }));
  await pause(page, 1300);
  await page.keyboard.press("Escape");
  await pause(page, 900);

  // The drawer.
  await press(page, overlays.getByRole("button", { name: "Menyu (drawer)" }));
  await pause(page, 1300);
  await press(page, page.getByRole("dialog").getByRole("link", { name: "Lablar" }));
  await pause(page, 900);

  // A select-like menu, and the tooltip.
  const select = overlays.getByRole("button", { name: "Kurslarim" });
  await press(page, select);
  await pause(page, 900);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await pause(page, 500);
  await page.keyboard.press("Escape");
  await pause(page, 600);
  await hover(page, overlays.getByRole("button", { name: "Bildirishnomalar" }), 1500);

  // Toasts: four at once (three stay), a pause under the pointer, the rollback toast.
  await press(page, overlays.getByRole("button", { name: "four at once" }));
  await pause(page, 1500);
  await hover(
    page,
    page
      .getByRole("region", { name: /Bildirishnomalar/ })
      .locator("li")
      .first(),
    2500,
  );
  await press(page, overlays.getByRole("button", { name: "rollback (optimistic)" }));
  await pause(page, 6000);
  await keep(page, "overlays");
});

async function completeLesson(page: Page) {
  await press(page, page.getByRole("button", { name: "Darsni tugatdim" }));
  await expect(page.getByText("✓ Dars tugatildi")).toBeVisible();
  await expect(page.locator("main [role=status]").first()).toContainText("KUBE");
  await pause(page, 2500);
}

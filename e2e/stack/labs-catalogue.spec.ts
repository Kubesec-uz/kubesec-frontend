import { expect, test, type Locator, type Page } from "@playwright/test";
import { WEB } from "./env.ts";
import { COURSE, learner, stopLab, terminalRows } from "./lab-page.ts";

/**
 * The learners' lab catalogue against the running stack (step 15, backend D-191; the v2.4 Labs
 * board, step 16): the seeded learner opens /play "Topshiriqli lablar", sees the numbers and tracks
 * core-api sends, starts a catalogue lab without a lesson, finds it in the banner and on its card,
 * and stops it. The stack's fake driver makes the environment at once (as in labs.spec.ts). The
 * stack publishes the catalogue's `ready` labs (D-188): Bash skriptlar, Git, Kubernetes asoslari,
 * Kubernetes xavfsizligi and OpenTofu, 50 in all. Other stack tests use the same learner, so the
 * numbers are compared with each other, not with fixed values.
 */

test.skip(
  process.env.KUBESEC_LABS_DRIVER === "real",
  "the stack runs real labs on the lab host; this test needs the fake driver",
);

const stats = (page: Page) => page.getByRole("region", { name: "Lablardagi natijalaringiz" });
const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
/** The live session's banner ("FAOL SESSIYA"), named by its lab. */
const banner = (page: Page) => page.locator('section[aria-labelledby="active-lab-title"]');

/** "{a} / {b}" read from a text. */
async function fraction(target: Locator, pattern: RegExp) {
  const match = pattern.exec((await target.textContent()) ?? "");
  expect(match, `${pattern} in the text`).not.toBeNull();
  return { done: Number(match![1]), total: Number(match![2]) };
}

/** Stops the learner's live session, if an earlier run left one. */
async function stopLiveSession(page: Page) {
  if ((await banner(page).count()) === 0) return;
  await banner(page)
    .getByRole("link", { name: /^Davom etish / })
    .click();
  await page.waitForURL(/\/play\/sessions\//);
  await stopLab(page);
  await page.goto(`${WEB}/play`);
}

test("catalogue: the learner sees core-api's numbers and tracks, starts a lab, and stops it", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const { context, page } = await learner(browser);
  await page.goto(`${WEB}/play`);
  await expect(page.getByRole("heading", { name: "Amaliyot", level: 1 })).toBeVisible();
  await stopLiveSession(page);
  await expect(banner(page)).toHaveCount(0);

  // The tracks with published labs, and the course that runs the security labs.
  const tracks = [
    "Bash skriptlar",
    "Git",
    "Kubernetes asoslari",
    "Kubernetes xavfsizligi",
    "OpenTofu (IaC)",
  ];
  for (const name of tracks) await expect(section(page, name)).toBeVisible();
  await expect(
    section(page, "Kubernetes xavfsizligi").getByRole("link", { name: /^Kurs sifatida oʻtish/ }),
  ).toHaveAttribute("href", `/uz/courses/${COURSE}`);
  await expect(section(page, "Tez orada")).toContainText("Linux asoslari");

  // The stats tile agrees with the tracks: passed and total are the sums of theirs.
  const tile = stats(page).getByRole("listitem").filter({ hasText: "BAJARILGAN LABLAR" });
  const all = await fraction(tile, /(\d+) \/ (\d+)/);
  let done = 0;
  let total = 0;
  for (const heading of await page.getByRole("main").getByRole("heading", { level: 2 }).all()) {
    const name = (await heading.textContent()) ?? "";
    if (name === "Tez orada") continue;
    const own = await fraction(section(page, name), /(\d+) \/ (\d+) bajarildi/);
    done += own.done;
    total += own.total;
  }
  expect({ done, total }).toEqual(all);
  expect(total, "published labs").toBeGreaterThanOrEqual(50);
  await expect(stats(page)).toContainText(/BUGUNGI LIMIT\d+ daqlab vaqti qoldi/);
  await expect(stats(page)).toContainText(/LABLARDAN KUBE BALL\d+shu oyda \+\d+/);

  // A chosen track shows all its labs, and the address keeps the choice.
  const basics = section(page, "Kubernetes asoslari");
  const count = (await fraction(basics, /(\d+) \/ (\d+) bajarildi/)).total;
  await page
    .getByRole("radiogroup", { name: "Yoʻnalish" })
    .getByRole("radio", { name: "Kubernetes asoslari" })
    .click();
  await expect(page).toHaveURL(/\/play\?track=k8s-basics$/);
  await expect(basics.getByRole("article")).toHaveCount(count);

  // The first lab of the track starts without a lesson.
  const card = basics.getByRole("article").first();
  const title = ((await card.getByRole("heading", { level: 3 }).textContent()) ?? "").trim();
  // "Boshlash <title>": the button is named by its word and the card's title (D-19.41).
  await card.getByRole("button", { name: new RegExp(` ${literal(title)}$`) }).click();
  await page.waitForURL(/\/play\/sessions\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  const session = new URL(page.url()).pathname;
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  await expect(terminalRows(page)).toContainText("student@lab:~$", { timeout: 60_000 });

  // The catalogue shows it: the banner, the card in progress, both leading to the session.
  await page.goto(`${WEB}/play`);
  await expect(banner(page)).toContainText(title);
  await expect(stats(page).getByRole("listitem").filter({ hasText: "JARAYONDA" })).toHaveText(
    /^JARAYONDA[1-9]\d*tugallanmagan sessiya$/,
  );
  const own = section(page, "Kubernetes asoslari").getByRole("article", { name: title });
  await expect(own).toContainText("Jarayonda");
  await expect(own.getByRole("link", { name: `Davom etish ${title}` })).toHaveAttribute(
    "href",
    session,
  );
  await banner(page)
    .getByRole("link", { name: `Davom etish ${title}` })
    .click();
  await page.waitForURL((url) => url.pathname === session);

  await stopLab(page);
  await page.goto(`${WEB}/play`);
  await expect(banner(page)).toHaveCount(0);
  await context.close();
});

/** `text` as a regular expression that matches it literally. */
function literal(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

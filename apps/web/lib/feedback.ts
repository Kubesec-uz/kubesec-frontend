import { splitLocale } from "./routes";

/** What `POST /api/v1/feedback` accepts (backend D-294, D-297). */
export const FEEDBACK_TEXT_MAX = 2000;
export const SCREENSHOT_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const SCREENSHOT_MAX_BYTES = 2 * 1024 * 1024;

export type ScreenshotProblem = "wrongType" | "tooLarge";

export function screenshotProblem(file: Pick<File, "type" | "size">): ScreenshotProblem | null {
  if (!SCREENSHOT_TYPES.includes(file.type)) return "wrongType";
  return file.size > SCREENSHOT_MAX_BYTES ? "tooLarge" : null;
}

/** Pages whose address ends in a code: a class's invitation, a certificate. */
const PAGES_WITH_CODES = ["join", "verify"];

/**
 * The page's address as it is sent and shown: the path alone, and `…` for a code in it. core-api
 * drops the same again, whatever it gets (backend D-295).
 */
export function feedbackPage(pathname: string): string {
  const { locale, path } = splitLocale(pathname);
  const [page = "", code] = path.split("/").filter(Boolean);
  if (!code || !PAGES_WITH_CODES.includes(page)) return pathname;
  return `${locale ? `/${locale}` : ""}/${page}/…`;
}

/**
 * Screens people work in to their edges, where a floating button would lie on the work (D-19.97):
 * lessons with their players and quizzes, lab workspaces, a running exam, live rooms and the
 * studio, visual lessons, the editors, and the developers' own pages.
 */
const WITHOUT_BUTTON = [
  /^\/learn\/[^/]+\/lab\//,
  /^\/learn\/[^/]+\/exam$/,
  /^\/learn\/[^/]+\/(?!exam(?:\/|$))[^/]+$/,
  /^\/play\/sessions\//,
  /^\/live\/./,
  /^\/visual\//,
  /^\/teach\/content\/(?:lessons|visual)\//,
  /^\/dev\//,
  /^\/ui$/,
];

export function offersFeedback(pathname: string): boolean {
  const path = splitLocale(pathname).path.replace(/(?<=.)\/+$/, "");
  return !WITHOUT_BUTTON.some((screen) => screen.test(path));
}

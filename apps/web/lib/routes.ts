/**
 * Route map (PROMPT.md "Screens → routes"). "O'quv yo'llari" has no screen of its own yet;
 * it points at the catalog until one is designed.
 */
export const routes = {
  home: "/",
  courses: "/courses",
  paths: "/courses?view=paths",
  docs: "/docs",
  articles: "/articles",
  pricing: "/pricing",
  checkout: "/checkout",
  about: "/about",
  community: "/community",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  verify: "/verify",
  /** Public check of a certificate; the PDF's QR code opens it. */
  verifyCertificate: (code: string) => `/verify/${encodeURIComponent(code)}`,
  learn: "/learn",
  /** Phase 6 screens (design v2): the not-found page until then. */
  classes: "/classes",
  live: "/live",
  play: "/play",
  playServers: "/play/servers",
  ctf: "/ctf",
  ctfCompetitions: "/ctf/competitions",
  profile: "/profile",
  certificates: "/profile/certificates",
  settings: "/settings",
  payments: "/settings/payments",
  notifications: "/notifications",
} as const;

/** Learner routes for a course item: labs have their own screen, the rest open as a lesson. */
export function learnItemHref(course: string, item: { slug: string; kind: string }) {
  if (item.kind === "lab") return `${routes.learn}/${course}/lab/${item.slug}`;
  return `${routes.learn}/${course}/${item.slug}`;
}

export const docHref = (group: string, slug: string) => `${routes.docs}/${group}/${slug}`;

export const examHref = (course: string) => `${routes.learn}/${course}/exam`;
export const examResultHref = (course: string, attempt: string) =>
  `${examHref(course)}/result?attempt=${attempt}`;

/** The sign-in screen with the way back. */
export const loginHref = (callbackUrl: string) =>
  `${routes.login}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

/** Screens that need a signed-in learner. */
const PROTECTED = [
  routes.learn,
  routes.play,
  routes.ctf,
  routes.profile,
  routes.settings,
  routes.notifications,
  routes.checkout,
];

export function isProtected(pathname: string): boolean {
  return PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

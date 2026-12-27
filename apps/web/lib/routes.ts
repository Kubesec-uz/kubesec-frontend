import { isLocale, type Locale } from "../i18n/config";

/**
 * Route map (PROMPT.md "Screens → routes"). The paths have no language: the locale-aware `Link`
 * and `redirect` of `@/i18n/navigation` add the current one ("/learn" → "/ru/learn"). "O'quv yo'llari" has no screen of its own yet;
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
  /** A forum thread (public; replying needs a sign-in). */
  thread: (id: string) => `/community/threads/${id}`,
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  verify: "/verify",
  /** Public check of a certificate; the PDF's QR code opens it. */
  verifyCertificate: (code: string) => `/verify/${encodeURIComponent(code)}`,
  learn: "/learn",
  classes: "/classes",
  /** A class; `tab` opens one of its tabs (`?tab=`). */
  classPage: (id: string, tab?: string) => `/classes/${id}${tab ? `?tab=${tab}` : ""}`,
  /** The invite link's page. */
  join: (code: string) => `/join/${encodeURIComponent(code)}`,
  live: "/live",
  liveLesson: (id: string) => `/live/${id}`,
  /** The teacher's way into the studio: the lesson on air, else the next one. */
  liveStudio: "/live/studio",
  studio: (id: string) => `/live/${id}/studio`,
  /** One student's work in a class, for the class's teachers (step 21). */
  classStudent: (id: string, userId: string) => `/classes/${id}/students/${userId}`,
  /** The teacher's area (step 21): home, the texts of their lessons, their public page's form. */
  teach: "/teach",
  teachContent: "/teach/content",
  /** The editor of a lesson's text in one language (`?lang=`, Uzbek without it). */
  teachLesson: (id: string, lang?: string) =>
    `/teach/content/lessons/${id}${lang && lang !== "uz" ? `?lang=${lang}` : ""}`,
  /** The form of a new lesson in a course the teacher teaches. */
  teachNewLesson: (courseId: string) => `/teach/content/lessons/new?course=${courseId}`,
  /** The editor of one of the teacher's visual lessons, and the form of a new one. */
  teachVisual: (id: string) => `/teach/content/visual/${id}`,
  teachVisualRevision: (id: string, revision: string) =>
    `/teach/content/visual/${id}?revision=${revision}#revision`,
  teachNewVisual: "/teach/content/visual/new",
  teachProfile: "/teach/profile",
  /** A teacher's public page (only when the teacher made it public). */
  teacherPage: (slug: string) => `/teachers/${slug}`,
  /** The teacher's gradebook as a file (a route handler streams the API's CSV). */
  gradebookCsv: (id: string) => `/classes/${id}/gradebook.csv`,
  /** "Topshiriqli lablar": the lab catalogue, the first of /play's tabs. */
  play: "/play",
  /** "Erkin muhitlar": the playgrounds. */
  playFree: "/play/free",
  playServers: "/play/servers",
  /** A playground session's screen (the same screen as a lesson's lab). */
  playSession: (id: string) => `/play/sessions/${id}`,
  /** The same screen for a CTF challenge's instance: it leads back to the challenge. */
  ctfSession: (id: string, slug: string, challenge: string) =>
    `/play/sessions/${id}?event=${slug}&challenge=${challenge}`,
  /** A lab session's event stream: a route handler adds the access token (D-123). */
  labEvents: (id: string) => `/labs/sessions/${id}/events`,
  /**
   * A visual lesson on its own page. The page is the visual-lesson renderer's (step 21, another
   * part of the step); the texts of lessons and docs link to it from a `visual` block.
   */
  visualLesson: (slug: string) => `/visual/${slug}`,
  ctf: "/ctf",
  ctfCompetitions: "/ctf/competitions",
  /** A CTF event: its board, its challenges and its live scoreboard (step 20). */
  ctfEvent: (slug: string) => `/ctf/${slug}`,
  ctfChallenge: (slug: string, id: string) => `/ctf/${slug}/challenges/${id}`,
  /** An event's nudges (Server-Sent Events): a route handler adds the access token. */
  ctfStream: (slug: string) => `/ctf/events/${slug}/stream`,
  /** A challenge's file: a route handler adds the access token and streams it on. */
  ctfAttachment: (slug: string, id: string, attachment: string) =>
    `/ctf/events/${slug}/challenges/${id}/attachments/${attachment}`,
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

/** A docs page by its path in the page's language ("xavfsizlik/network-policy", step 21). */
export const docHref = (path: string) => `${routes.docs}/${path}`;

/** The docs search page; with `query`, its results. */
export const docsSearchHref = (query?: string) =>
  `${routes.docs}/search${query ? `?q=${encodeURIComponent(query)}` : ""}`;

export const COMMUNITY_TABS = ["events", "forum", "ctf"] as const;
export type CommunityTab = (typeof COMMUNITY_TABS)[number];

/**
 * The community page on a tab (events, the first, has no `tab`). The forum takes a tag filter and
 * the cursor of a later page.
 */
export function communityHref(tab: CommunityTab, forum: { tag?: string; cursor?: string } = {}) {
  const query = new URLSearchParams();
  if (tab !== "events") query.set("tab", tab);
  if (tab === "forum" && forum.tag) query.set("tag", forum.tag);
  if (tab === "forum" && forum.cursor) query.set("cursor", forum.cursor);
  const search = query.toString();
  return search ? `${routes.community}?${search}` : routes.community;
}

export const examHref = (course: string) => `${routes.learn}/${course}/exam`;
export const examResultHref = (course: string, attempt: string) =>
  `${examHref(course)}/result?attempt=${attempt}`;

/** The sign-in screen with the way back (no language: see `localizedHref`). */
export const loginHref = (callbackUrl: string) =>
  `${routes.login}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

/** A path of the route map in one language: ("ru", "/learn?x=1") → "/ru/learn?x=1". */
export function localizedHref(locale: Locale, href: string): string {
  return href === "/"
    ? `/${locale}`
    : href.startsWith("/?")
      ? `/${locale}${href.slice(1)}`
      : `/${locale}${href}`;
}

/** The language prefix of a path and the path without it: "/ru/learn" → ru, "/learn". */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (!isLocale(first)) return { locale: null, path: pathname };
  return { locale: first, path: `/${rest.join("/")}` };
}

/**
 * Addresses that are not pages and have no language: the sign-in start, a lab's event stream,
 * a CTF event's stream and files, the gradebook file, robots.txt and the sitemap. The proxy leaves them as they are.
 */
const UNLOCALIZED = [
  /^\/auth\/start$/,
  /^\/labs\/sessions\/[^/]+\/events$/,
  /^\/ctf\/events\/[^/]+\/stream$/,
  /^\/ctf\/events\/[^/]+\/challenges\/[^/]+\/attachments\/[^/]+$/,
  /^\/classes\/[^/]+\/gradebook\.csv$/,
  /^\/(robots\.txt|sitemap\.xml)$/,
];

export const isUnlocalized = (pathname: string) =>
  UNLOCALIZED.some((pattern) => pattern.test(pathname));

/** A file by its name, not a page. */
export const isFile = (pathname: string) => /\.(?:ico|png|svg|woff2)$/.test(pathname);

/** The route handlers under /api/ (app/api): they answer with data or a file, not a page. */
export const isHandler = (pathname: string) => /^\/api\/(auth|media)\//.test(pathname);

/** Screens that need a signed-in learner. */
const PROTECTED = [
  routes.learn,
  routes.play,
  routes.ctf,
  routes.profile,
  routes.classes,
  routes.teach,
  routes.settings,
  routes.notifications,
  routes.checkout,
];

/** The invite page needs an account (joining does), and so does the teacher's studio. */
const PROTECTED_PATTERNS = [
  /^\/join(\/|$)/,
  /^\/live\/studio(\/|$)/,
  /^\/live\/[^/]+\/studio(\/|$)/,
];

/**
 * Whether the path's percent escapes decode. Next.js answers a broken one ("/join/%E0%A4%A") in a
 * dynamic segment with a 500 before any page runs, so the proxy shows the not-found page instead.
 */
export function isDecodable(pathname: string): boolean {
  try {
    decodeURIComponent(pathname);
    return true;
  } catch {
    return false;
  }
}

/** Whether a path without the language prefix needs a signed-in learner. */
export function isProtected(pathname: string): boolean {
  return (
    PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
    PROTECTED_PATTERNS.some((pattern) => pattern.test(pathname))
  );
}

/** Admin route map (PROMPT.md "Screens → routes", admin app). */
export const routes = {
  signIn: "/signin",
  overview: "/",
  users: "/users",
  newUser: "/users/new",
  user: (id: string) => `/users/${id}`,
  /** The invite codes of the closed beta (step 22). */
  invites: "/users/invites",
  newInvite: "/users/invites/new",
  invite: (id: string) => `/users/invites/${id}`,
  courses: "/courses",
  newCourse: "/courses/new",
  course: (id: string) => `/courses/${id}`,
  newLesson: (course: string, module: string) => `/courses/${course}/lessons/new?module=${module}`,
  /**
   * The editor of a lesson in one language (step 21): `lang` is the text's language (Uzbek
   * without it), `review` shows the submitted text beside the published one.
   */
  lesson: (course: string, lesson: string, lang?: string, review?: boolean) =>
    `/courses/${course}/lessons/${lesson}${lang || review ? `?lang=${lang ?? "uz"}${review ? "&review=1" : ""}` : ""}`,
  lessonRevision: (course: string, lesson: string, lang: string, revision: string) =>
    `/courses/${course}/lessons/${lesson}?lang=${lang}&revision=${revision}#revision`,
  labs: "/labs",
  labSessions: "/labs/sessions",
  newLabTemplate: "/labs/templates/new",
  labTemplate: (id: string, version?: number) =>
    `/labs/templates/${id}${version ? `?version=${version}` : ""}`,
  exams: "/exams",
  newExam: "/exams/new",
  exam: (id: string) => `/exams/${id}`,
  /**
   * AdminLive (design v2). After Google, core-api's callback sends the admin here with
   * `?youtube=<outcome>` (D-19.51).
   */
  live: "/live",
  content: "/content",
  /** "Tarjimalar" (step 19): how complete the catalogues and the content translations are. */
  translations: "/translations",
  article: (id: string) => `/content?edit=${id}#editor`,
  /** Editable pages of the public site (step 20): "about", per language. */
  pages: "/content/pages",
  page: (slug: string, locale: string) => `/content/pages/${slug}/${locale}`,
  pageRevision: (slug: string, locale: string, revision: string) =>
    `/content/pages/${slug}/${locale}?revision=${revision}#revision`,
  /** Docs (step 21): the tree of sections and pages, and a page's editor per language. */
  docs: "/content/docs",
  docsPage: (id: string, lang?: string, review?: boolean) =>
    `/content/docs/${id}${lang || review ? `?lang=${lang ?? "uz"}${review ? "&review=1" : ""}` : ""}`,
  docsPageRevision: (id: string, lang: string, revision: string) =>
    `/content/docs/${id}?lang=${lang}&revision=${revision}#revision`,
  /** Texts that wait for an administrator: submitted lessons and docs pages (step 21). */
  review: "/content/review",
  /** Where a text's Markdown file is downloaded (a route handler, not a page). */
  contentExport: (kind: "lessons" | "docs", id: string, lang: string) =>
    `/api/content/${kind}/${id}/${lang}/export`,
  /** Visual lessons (step 21): the list, and the editor of one. */
  visualLessons: "/content/visual",
  visualLesson: (id: string) => `/content/visual/${id}`,
  visualRevision: (id: string, revision: string) =>
    `/content/visual/${id}?revision=${revision}#revision`,
  /** CTF (step 20): the section opens on its events. */
  ctf: "/ctf",
  ctfEvents: "/ctf/events",
  newCtfEvent: "/ctf/events/new",
  ctfEvent: (id: string) => `/ctf/events/${id}`,
  /** The view of a running event: solves, tries, incidents, the full scoreboard, the log. */
  ctfMonitor: (id: string) => `/ctf/events/${id}/monitor`,
  ctfChallenges: "/ctf/challenges",
  newCtfChallenge: "/ctf/challenges/new",
  importCtfChallenge: "/ctf/challenges/import",
  ctfChallenge: (id: string) => `/ctf/challenges/${id}`,
  /** The challenge as a learner would get it in one language. */
  ctfChallengePreview: (id: string, locale: string) =>
    `/ctf/challenges/${id}?preview=${locale}#preview`,
  /** Where a challenge's file is sent (a route handler, not a page; D-19.61). */
  ctfAttachmentUpload: (id: string, name: string) =>
    `/api/ctf/challenges/${id}/attachments?name=${encodeURIComponent(name)}`,
  payments: "/payments",
  payment: (id: string) => `/payments/${id}`,
  /** What people sent with the web app's feedback button (step 22). */
  feedback: "/feedback",
  feedbackMessage: (id: string) => `/feedback/${id}`,
  /** Where a message's screenshot is loaded (a route handler, not a page). */
  feedbackScreenshot: (id: string) => `/api/feedback/${id}/screenshot`,
  /** The CSV files asked for on /users and /payments. */
  exports: "/exports",
  exportFile: (id: string) => `/exports/${id}/file`,
  settings: "/settings",
} as const;

/**
 * Whether the path's percent escapes decode. Next.js answers a broken one ("/users/%E0%A4%A") in a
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

/** A file by its name, not a page. */
export const isFile = (pathname: string) => /\.(?:ico|png|svg|woff2)$/.test(pathname);

/** The route handlers (app/api, app/exports): they answer with data or a file, not a page. */
export const isHandler = (pathname: string) =>
  /^\/api\/(auth|content|ctf|feedback|media)\/|^\/exports\/[^/]+\/file$/.test(pathname);

/** The sign-in page with the way back. */
export const signInHref = (callbackUrl: string) =>
  callbackUrl === "/"
    ? routes.signIn
    : `${routes.signIn}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

/** `path?a=1&b=2`, without the empty values. */
export function withQuery(path: string, query: Record<string, string | null | undefined>) {
  const entries = Object.entries(query).filter((entry): entry is [string, string] => !!entry[1]);
  return entries.length ? `${path}?${new URLSearchParams(entries)}` : path;
}

/**
 * Sidebar order (design v2: "Jonli darslar" between "Imtihonlar" and "Maqolalar"). "CTF"
 * (step 20) follows the exams; "Sahifalar" (step 20), "Darsliklar", "Koʻrib chiqish" and
 * "Vizual darslar" (step 21) and "Tarjimalar" (step 19), none of them in the design, follow the
 * content. "Fikrlar" (step 22), not in the design either, follows the payments.
 */
export const sidebarItems = [
  { key: "overview", href: routes.overview },
  { key: "users", href: routes.users },
  { key: "courses", href: routes.courses },
  { key: "labs", href: routes.labs },
  { key: "exams", href: routes.exams },
  { key: "ctf", href: routes.ctf },
  { key: "live", href: routes.live },
  { key: "content", href: routes.content },
  { key: "pages", href: routes.pages },
  { key: "docs", href: routes.docs },
  { key: "review", href: routes.review },
  { key: "visual", href: routes.visualLessons },
  { key: "translations", href: routes.translations },
  { key: "payments", href: routes.payments },
  { key: "feedback", href: routes.feedback },
  { key: "settings", href: routes.settings },
] as const;

/**
 * The sidebar item for a path: exact for "/", otherwise the section prefix; the longest one when
 * a section lies inside another ("/content/pages" inside "/content").
 */
export function activeSection(pathname: string): string | undefined {
  return sidebarItems
    .map(({ href }) => href)
    .filter((href) =>
      href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`),
    )
    .sort((a, b) => b.length - a.length)[0];
}

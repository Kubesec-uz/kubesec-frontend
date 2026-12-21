/** Admin route map (PROMPT.md "Screens → routes", admin app). */
export const routes = {
  signIn: "/signin",
  overview: "/",
  users: "/users",
  newUser: "/users/new",
  user: (id: string) => `/users/${id}`,
  courses: "/courses",
  newCourse: "/courses/new",
  course: (id: string) => `/courses/${id}`,
  newLesson: (course: string, module: string) => `/courses/${course}/lessons/new?module=${module}`,
  lesson: (course: string, lesson: string) => `/courses/${course}/lessons/${lesson}`,
  labs: "/labs",
  labSessions: "/labs/sessions",
  newLabTemplate: "/labs/templates/new",
  labTemplate: (id: string, version?: number) =>
    `/labs/templates/${id}${version ? `?version=${version}` : ""}`,
  exams: "/exams",
  newExam: "/exams/new",
  exam: (id: string) => `/exams/${id}`,
  /** AdminLive (design v2); `/live/youtube/callback` is where Google sends the admin back. */
  live: "/live",
  youtubeCallback: "/live/youtube/callback",
  content: "/content",
  /** "Tarjimalar" (step 19): how complete the catalogues and the content translations are. */
  translations: "/translations",
  article: (id: string) => `/content?edit=${id}#editor`,
  payments: "/payments",
  payment: (id: string) => `/payments/${id}`,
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
 * Sidebar order (design v2: "Jonli darslar" between "Imtihonlar" and "Maqolalar"). "Tarjimalar"
 * (not in the design) follows the content it counts.
 */
export const sidebarItems = [
  { key: "overview", href: routes.overview },
  { key: "users", href: routes.users },
  { key: "courses", href: routes.courses },
  { key: "labs", href: routes.labs },
  { key: "exams", href: routes.exams },
  { key: "live", href: routes.live },
  { key: "content", href: routes.content },
  { key: "translations", href: routes.translations },
  { key: "payments", href: routes.payments },
  { key: "settings", href: routes.settings },
] as const;

/** The sidebar item for a path: exact for "/", otherwise the section prefix. */
export function activeSection(pathname: string): string | undefined {
  return sidebarItems.find(({ href }) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`),
  )?.href;
}

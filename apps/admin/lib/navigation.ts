/** Admin route map (PROMPT.md "Screens → routes", admin app). */
export const routes = {
  overview: "/",
  users: "/users",
  courses: "/courses",
  course: (id: string) => `/courses/${id}`,
  labs: "/labs",
  exams: "/exams",
  exam: (id: string) => `/exams/${id}`,
  /** AdminLive is a Phase 6 screen (design v2): the not-found page until then. */
  live: "/live",
  content: "/content",
  payments: "/payments",
  settings: "/settings",
} as const;

/** Sidebar order (design v2: "Jonli darslar" between "Imtihonlar" and "Maqolalar"). */
export const sidebarItems = [
  { key: "overview", href: routes.overview },
  { key: "users", href: routes.users },
  { key: "courses", href: routes.courses },
  { key: "labs", href: routes.labs },
  { key: "exams", href: routes.exams },
  { key: "live", href: routes.live },
  { key: "content", href: routes.content },
  { key: "payments", href: routes.payments },
  { key: "settings", href: routes.settings },
] as const;

/** The sidebar item for a path: exact for "/", otherwise the section prefix. */
export function activeSection(pathname: string): string | undefined {
  return sidebarItems.find(({ href }) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`),
  )?.href;
}

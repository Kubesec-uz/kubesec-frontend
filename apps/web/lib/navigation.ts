import type {
  AppHeaderProps,
  AppSection,
  FooterColumn,
  PublicHeaderProps,
  PublicNavItem,
} from "@kubesec/ui";
import { getTranslations } from "next-intl/server";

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
  notifications: "/notifications",
} as const;

/** Learner routes for a course item: video lesson, lab or the course exam (PROMPT.md routes). */
export function learnItemHref(course: string, item: { slug: string; kind: string }) {
  if (item.kind === "lab") return `${routes.learn}/${course}/lab/${item.slug}`;
  if (item.kind === "quiz") return `${routes.learn}/${course}/exam`;
  return `${routes.learn}/${course}/${item.slug}`;
}

export async function getPublicHeaderProps(
  activeHref?: string,
): Promise<Omit<PublicHeaderProps, "user">> {
  const t = await getTranslations();
  const items: PublicNavItem[] = [
    {
      label: t("nav.learn"),
      href: routes.courses,
      match: [routes.courses, routes.articles],
      items: [
        { label: t("nav.learnMenu.courses"), href: routes.courses },
        { label: t("nav.learnMenu.paths"), href: routes.paths },
        { label: t("nav.learnMenu.docs"), href: routes.docs },
        { label: t("nav.learnMenu.articles"), href: routes.articles },
      ],
    },
    {
      label: t("nav.practice"),
      href: routes.play,
      match: [routes.play],
      items: [
        { label: t("nav.practiceMenu.labs"), href: routes.play },
        { label: t("nav.practiceMenu.servers"), href: routes.playServers },
      ],
    },
    {
      label: t("nav.ctf"),
      href: routes.ctf,
      // The design highlights "CTF" on the community page.
      match: [routes.ctf, routes.community],
      items: [
        { label: t("nav.ctfMenu.leaderboard"), href: routes.ctf },
        { label: t("nav.ctfMenu.competitions"), href: routes.ctfCompetitions },
      ],
    },
    { label: t("nav.docs"), href: routes.docs, match: [routes.docs] },
    { label: t("nav.pricing"), href: routes.pricing, match: [routes.pricing, routes.checkout] },
    { label: t("nav.companies"), href: routes.about, tone: "warning" },
  ];
  return {
    items,
    activeHref,
    homeHref: routes.home,
    homeLabel: t("common.logoHome"),
    navLabel: t("nav.label"),
    login: { label: t("nav.login"), href: routes.login },
    register: { label: t("nav.register"), href: routes.register },
  };
}

export async function getFooterProps(): Promise<{
  tagline: string;
  columns: FooterColumn[];
  copyright: string;
  homeLabel: string;
}> {
  const t = await getTranslations();
  return {
    tagline: t("footer.tagline"),
    copyright: t("footer.copyright"),
    homeLabel: t("common.logoHome"),
    columns: [
      {
        title: t("footer.learn"),
        links: [
          { label: t("footer.courses"), href: routes.courses },
          { label: t("footer.docs"), href: routes.docs },
          { label: t("footer.articles"), href: routes.articles },
        ],
      },
      {
        title: t("footer.practice"),
        links: [
          { label: t("footer.labs"), href: routes.play },
          { label: t("footer.exams"), href: routes.learn },
          { label: t("footer.ctf"), href: routes.ctf },
        ],
      },
      {
        title: t("footer.company"),
        links: [
          { label: t("footer.about"), href: routes.about },
          { label: t("footer.pricing"), href: routes.pricing },
          { label: t("footer.community"), href: routes.community },
        ],
      },
    ],
  };
}

/** The learner header; the active item follows the path unless `active` is given. */
export async function getAppHeaderProps(
  user: { initials: string },
  active?: AppSection,
): Promise<AppHeaderProps> {
  const t = await getTranslations();
  return {
    active,
    homeHref: routes.home,
    homeLabel: t("common.logoHome"),
    navLabel: t("nav.label"),
    items: [
      { id: "learn", label: t("nav.learn"), href: routes.learn, exact: true },
      { id: "classes", label: t("nav.classes"), href: routes.classes },
      { id: "live", label: t("nav.live"), href: routes.live },
      { id: "practice", label: t("nav.practice"), href: routes.play },
      { id: "ctf", label: t("nav.ctf"), href: routes.ctf },
      { id: "community", label: t("nav.community"), href: routes.community },
    ],
    notifications: { href: routes.notifications, label: t("nav.notifications"), unread: true },
    user: { initials: user.initials, href: routes.profile, label: t("common.profile") },
  };
}

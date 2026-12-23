import type {
  AppHeaderProps,
  AppSection,
  FooterColumn,
  PublicHeaderProps,
  PublicNavItem,
} from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { billingEnabled } from "@/lib/billing";
import { routes } from "@/lib/routes";

/** "Tez kunda" beside the pricing link while nothing is sold (D-19.54). */
const pricingBadge = (t: Awaited<ReturnType<typeof getTranslations>>) =>
  billingEnabled() ? undefined : t("nav.pricingSoon");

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
        { label: t("nav.practiceMenu.free"), href: routes.playFree },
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
    {
      label: t("nav.pricing"),
      href: routes.pricing,
      match: [routes.pricing, routes.checkout],
      badge: pricingBadge(t),
    },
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
          { label: t("footer.pricing"), href: routes.pricing, badge: pricingBadge(t) },
          { label: t("footer.community"), href: routes.community },
        ],
      },
    ],
  };
}

/** The learner header; the active item follows the path unless `active` is given. */
export async function getAppHeaderProps(
  user: { initials: string; unread: boolean },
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
    notifications: {
      href: routes.notifications,
      label: t("nav.notifications"),
      unread: user.unread,
    },
    user: { initials: user.initials, href: routes.profile, label: t("common.profile") },
  };
}

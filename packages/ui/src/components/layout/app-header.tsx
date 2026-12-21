"use client";

import { AppLink, useAppPathname } from "../navigation";
import { useEffect, useRef, type ReactNode, type Ref } from "react";
import {
  BellIcon,
  ClassroomIcon,
  CommunityIcon,
  FlagIcon,
  LearnIcon,
  LiveIcon,
  PracticeIcon,
} from "../../icons";
import { cn } from "../../lib/cn";
import { Avatar } from "../avatar";
import { IconButton, IndicatorDot } from "../icon-button";
import { Logo } from "../logo";
import { Presence } from "../../motion/presence";

export type AppSection = "learn" | "classes" | "live" | "practice" | "ctf" | "community";

const ICONS: Record<AppSection, (p: { size?: number }) => ReactNode> = {
  learn: LearnIcon,
  classes: ClassroomIcon,
  live: LiveIcon,
  practice: PracticeIcon,
  ctf: FlagIcon,
  community: CommunityIcon,
};

export type AppNavItem = {
  id: AppSection;
  label: string;
  href: string;
  /** Highlight only on the href itself, not on routes below it. */
  exact?: boolean;
};

function matches(item: AppNavItem, path: string) {
  if (path === item.href) return true;
  return !item.exact && path.startsWith(`${item.href}/`);
}

export type AppHeaderProps = {
  items: AppNavItem[];
  /** Defaults to the item matching the current path; none when nothing matches. */
  active?: AppSection;
  homeHref: string;
  homeLabel: string;
  navLabel: string;
  notifications: { href: string; label: string; unread?: boolean };
  user: { initials: string; href: string; label: string };
  /** The language switcher, next to the notifications (the app renders it). */
  languageMenu?: ReactNode;
};

/**
 * Learner header (design v2): logo, centred pill nav, bell, avatar. The row wraps; the pill
 * nav is at most the row's width and scrolls sideways when its six items do not fit (390px:
 * logo, nav and actions on three rows). The active item is scrolled into view.
 */
export function AppHeader({
  items,
  active,
  homeHref,
  homeLabel,
  navLabel,
  notifications,
  user,
  languageMenu,
}: AppHeaderProps) {
  const pathname = useAppPathname();
  const current = active ?? items.find((item) => matches(item, pathname))?.id;
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = activeRef.current;
    const nav = link?.parentElement;
    if (!link || !nav || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  return (
    <header className="px-6 py-4">
      <div className="max-w-page mx-auto flex flex-wrap items-center justify-between gap-4">
        <AppLink href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg">
          <Logo size="md" />
        </AppLink>

        <nav
          aria-label={navLabel}
          className="rounded-pill border-line-strong bg-overlay-nav-pill relative flex max-w-full gap-1 overflow-x-auto border p-1 whitespace-nowrap"
        >
          {items.map((item) => (
            <PillLink
              key={item.id}
              ref={item.id === current ? activeRef : undefined}
              item={item}
              active={item.id === current}
            />
          ))}
        </nav>

        <div className="flex items-center gap-3.5">
          {languageMenu}
          <IconButton asChild aria-label={notifications.label}>
            <AppLink href={notifications.href}>
              <BellIcon />
              <Presence present={Boolean(notifications.unread)}>
                <IndicatorDot />
              </Presence>
            </AppLink>
          </IconButton>
          <AppLink
            href={user.href}
            // The name keeps the visible initials (WCAG 2.5.3 label in name).
            aria-label={`${user.label} ${user.initials}`}
            className="text-body hover:text-fg flex items-center gap-1.5"
          >
            <Avatar initials={user.initials} size={36} />
            <span aria-hidden="true">▾</span>
          </AppLink>
        </div>
      </div>
    </header>
  );
}

function PillLink({
  item,
  active,
  ref,
}: {
  item: AppNavItem;
  active: boolean;
  ref?: Ref<HTMLAnchorElement>;
}) {
  const Icon = ICONS[item.id];
  return (
    <AppLink
      ref={ref}
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-pill text-15 flex shrink-0 items-center gap-2 px-4 py-[9px]",
        active
          ? "bg-nav-active text-base font-semibold hover:text-base"
          : "text-body hover:bg-card hover:text-fg",
      )}
    >
      <Icon size={16} />
      {item.label}
    </AppLink>
  );
}

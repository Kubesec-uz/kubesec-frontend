"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  BellIcon,
  CloseIcon,
  CommunityIcon,
  FlagIcon,
  LearnIcon,
  MenuIcon,
  PracticeIcon,
} from "../../icons";
import { cn } from "../../lib/cn";
import { Avatar } from "../avatar";
import { Dialog, DialogClose, DialogTrigger, DrawerContent } from "../dialog";
import { IconButton, IndicatorDot } from "../icon-button";
import { Logo } from "../logo";
import { Dialog as DialogPrimitive } from "radix-ui";

export type AppSection = "learn" | "practice" | "ctf" | "community";

const ICONS: Record<AppSection, (p: { size?: number }) => ReactNode> = {
  learn: LearnIcon,
  practice: PracticeIcon,
  ctf: FlagIcon,
  community: CommunityIcon,
};

export type AppNavItem = { id: AppSection; label: string; href: string };

export type AppHeaderProps = {
  items: AppNavItem[];
  active?: AppSection;
  homeHref: string;
  homeLabel: string;
  navLabel: string;
  notifications: { href: string; label: string; unread?: boolean };
  user: { initials: string; href: string; label: string };
  menu: { open: string; close: string };
};

/**
 * Learner header: logo, centred pill nav, bell, avatar.
 * Below 768px the pill nav moves into a drawer (agreed compact header: the design's pill
 * nav cannot fit 390px and overflows to ~515px).
 */
export function AppHeader({
  items,
  active,
  homeHref,
  homeLabel,
  navLabel,
  notifications,
  user,
  menu,
}: AppHeaderProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="px-6 py-4">
      <div className="max-w-page mx-auto flex items-center justify-between gap-4">
        <Link href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg">
          <Logo size="md" />
        </Link>

        <nav
          aria-label={navLabel}
          className="rounded-pill border-line-strong bg-overlay-nav-pill hidden gap-1 border p-1 md:flex"
        >
          {items.map((item) => (
            <PillLink key={item.id} item={item} active={item.id === active} />
          ))}
        </nav>

        <div className="flex items-center gap-3.5">
          <IconButton asChild aria-label={notifications.label}>
            <Link href={notifications.href}>
              <BellIcon />
              {notifications.unread ? <IndicatorDot /> : null}
            </Link>
          </IconButton>
          <Link
            href={user.href}
            aria-label={user.label}
            className="text-body hover:text-fg flex items-center gap-1.5"
          >
            <Avatar initials={user.initials} size={36} />
            <span aria-hidden="true">▾</span>
          </Link>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <IconButton aria-label={menu.open} className="md:hidden">
                <MenuIcon />
              </IconButton>
            </DialogTrigger>
            <DrawerContent side="right" aria-describedby={undefined}>
              <div className="border-line flex items-center justify-between border-b px-4 py-3">
                <DialogPrimitive.Title className="visually-hidden">
                  {navLabel}
                </DialogPrimitive.Title>
                <Logo size="md" />
                <DialogClose asChild>
                  <IconButton aria-label={menu.close}>
                    <CloseIcon />
                  </IconButton>
                </DialogClose>
              </div>
              <nav aria-label={navLabel} className="flex flex-col gap-1 p-3">
                {items.map((item) => (
                  <PillLink
                    key={item.id}
                    item={item}
                    active={item.id === active}
                    onNavigate={() => setOpen(false)}
                    block
                  />
                ))}
              </nav>
            </DrawerContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}

function PillLink({
  item,
  active,
  block,
  onNavigate,
}: {
  item: AppNavItem;
  active: boolean;
  block?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = ICONS[item.id];
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-pill text-15 flex items-center gap-2 px-4 py-[9px]",
        block && "min-h-11",
        active
          ? "bg-nav-active text-base font-semibold hover:text-base"
          : "text-body hover:bg-card hover:text-fg",
      )}
    >
      <Icon size={16} />
      {item.label}
    </Link>
  );
}

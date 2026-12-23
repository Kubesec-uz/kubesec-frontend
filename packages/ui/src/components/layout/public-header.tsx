"use client";

import type { ReactNode } from "react";
import { AppLink, useAppPathname } from "../navigation";
import { cn } from "../../lib/cn";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { buttonVariants } from "../button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu";
import { Logo } from "../logo";

export type NavLink = {
  label: string;
  href: string;
  /** A small pill after the label ("Tez kunda"); part of the link's name. */
  badge?: string;
};

/** A link's label, with its badge when it has one. */
export function NavLabel({ label, badge }: Pick<NavLink, "label" | "badge">) {
  if (!badge) return label;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {label}
      <Badge tone="muted" size="sm">
        {badge}
      </Badge>
    </span>
  );
}
export type PublicNavItem = NavLink & {
  /** Opens a menu instead of navigating ("O'rganish ▾"). */
  items?: NavLink[];
  /** "Kompaniyalar uchun" is amber. */
  tone?: "default" | "warning";
  /** Path prefixes that make this item the current section (e.g. ["/courses", "/articles"]). */
  match?: string[];
};

export type PublicHeaderProps = {
  items: PublicNavItem[];
  /** href of the current section; overrides matching on the current path. */
  activeHref?: string;
  homeHref?: string;
  homeLabel: string;
  navLabel: string;
  /** Signed-in visitor: shows the avatar link instead of the auth buttons. */
  user?: { initials: string; href: string; label: string };
  login: NavLink;
  register: NavLink;
  /** The language switcher, before the account links (the app renders it). */
  languageMenu?: ReactNode;
};

/**
 * One public header everywhere (agreed): 1240px, rgba(7,9,15,.9), bottom border.
 * Wraps onto two lines on small screens, as in the mobile designs.
 */
export function PublicHeader({
  items,
  activeHref,
  homeHref = "/",
  homeLabel,
  navLabel,
  user,
  login,
  register,
  languageMenu,
}: PublicHeaderProps) {
  const pathname = useAppPathname();
  const matches = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  const current = activeHref ?? items.find((item) => item.match?.some(matches))?.href;
  return (
    <header className="border-line bg-overlay-header border-b">
      <div className="max-w-page mx-auto box-content flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <AppLink href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg">
          <Logo size="lg" />
        </AppLink>
        <nav aria-label={navLabel} className="text-15 flex flex-wrap items-center gap-[26px]">
          {items.map((item) => {
            const active = item.href === current;
            const color = cn(
              item.tone === "warning"
                ? "text-warning hover:text-warning-light"
                : "text-body hover:text-fg",
              active && "font-semibold text-fg",
            );
            if (item.items?.length) {
              return (
                <DropdownMenu key={item.href}>
                  <DropdownMenuTrigger look="nav" className={color}>
                    {item.label}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {item.items.map((sub) => (
                      <DropdownMenuItem key={sub.href} asChild>
                        <AppLink href={sub.href}>{sub.label}</AppLink>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }
            return (
              <AppLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={color}
              >
                <NavLabel label={item.label} badge={item.badge} />
              </AppLink>
            );
          })}
        </nav>
        <div className="flex flex-wrap items-center justify-end gap-3.5">
          {languageMenu}
          {user ? (
            <AppLink
              href={user.href}
              aria-label={user.label}
              className="text-body hover:text-fg flex items-center gap-1.5"
            >
              <Avatar initials={user.initials} size={38} />
              <span aria-hidden="true">▾</span>
            </AppLink>
          ) : (
            <div className="flex items-center gap-2.5">
              <AppLink
                href={login.href}
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                {login.label}
              </AppLink>
              <AppLink
                href={register.href}
                className={buttonVariants({ variant: "gradient", size: "md" })}
              >
                {register.label}
              </AppLink>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

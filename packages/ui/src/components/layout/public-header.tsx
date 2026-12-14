"use client";

import Link from "next/link";
import { cn } from "../../lib/cn";
import { Avatar } from "../avatar";
import { buttonVariants } from "../button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu";
import { Logo } from "../logo";

export type NavLink = { label: string; href: string };
export type PublicNavItem = NavLink & {
  /** Opens a menu instead of navigating ("O'rganish ▾"). */
  items?: NavLink[];
  /** "Kompaniyalar uchun" is amber. */
  tone?: "default" | "warning";
};

export type PublicHeaderProps = {
  items: PublicNavItem[];
  /** href of the current section; that item is shown white and semibold. */
  activeHref?: string;
  homeHref?: string;
  homeLabel: string;
  navLabel: string;
  /** Signed-in visitor: shows the avatar link instead of the auth buttons. */
  user?: { initials: string; href: string; label: string };
  login: NavLink;
  register: NavLink;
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
}: PublicHeaderProps) {
  return (
    <header className="border-line bg-overlay-header border-b">
      <div className="max-w-page mx-auto box-content flex flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg">
          <Logo size="lg" />
        </Link>
        <nav aria-label={navLabel} className="text-15 flex flex-wrap items-center gap-[26px]">
          {items.map((item) => {
            const active = item.href === activeHref;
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
                        <Link href={sub.href}>{sub.label}</Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={color}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {user ? (
          <Link
            href={user.href}
            aria-label={user.label}
            className="text-body hover:text-fg flex items-center gap-1.5"
          >
            <Avatar initials={user.initials} size={38} />
            <span aria-hidden="true">▾</span>
          </Link>
        ) : (
          <div className="flex items-center gap-2.5">
            <Link href={login.href} className={buttonVariants({ variant: "outline", size: "md" })}>
              {login.label}
            </Link>
            <Link
              href={register.href}
              className={buttonVariants({ variant: "gradient", size: "md" })}
            >
              {register.label}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { CloseIcon, MenuIcon } from "../../icons";
import { cn } from "../../lib/cn";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Dialog, DialogClose, DialogTrigger, DrawerContent } from "../dialog";
import { IconButton } from "../icon-button";
import { Logo } from "../logo";
import type { NavLink } from "./public-header";

export type AdminSidebarProps = {
  items: NavLink[];
  activeHref: string;
  homeHref: string;
  homeLabel: string;
  navLabel: string;
  /** "Admin" pill next to the logo. */
  badgeLabel: string;
  user: { initials: string; name: ReactNode; role: ReactNode };
  /** Next to the user, e.g. the sign-out button (not in the design). */
  userAction?: ReactNode;
  menu: { open: string; close: string };
};

function SidebarBody({
  items,
  activeHref,
  homeHref,
  homeLabel,
  navLabel,
  badgeLabel,
  user,
  userAction,
  onNavigate,
}: Omit<AdminSidebarProps, "menu"> & { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-[22px] px-3.5 py-[22px]">
      <Link href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg px-2">
        <Logo size="sm">
          <Badge variant="solid" tone="warning" size="sm">
            {badgeLabel}
          </Badge>
        </Logo>
      </Link>
      <nav aria-label={navLabel} className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = item.href === activeHref;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-input text-15 px-3.5 py-[11px]",
                active
                  ? "bg-accent-soft text-fg shadow-nav-active hover:text-fg font-semibold"
                  : "text-body hover:bg-card hover:text-fg",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-line mt-auto flex items-center gap-2.5 rounded-md border p-3">
        <Avatar initials={user.initials} size={34} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-14 text-fg truncate font-semibold">{user.name}</span>
          <span className="text-12 text-subtle">{user.role}</span>
        </span>
        {userAction}
      </div>
    </div>
  );
}

/**
 * Admin navigation. From 1024px up it is the design's column: 240px of content (content-box)
 * + 14px padding each side + 1px border = 269px. Below that it becomes a top bar with a drawer
 * (agreed: the design stacks the whole sidebar above the page).
 */
export function AdminSidebar(props: AdminSidebarProps) {
  const [open, setOpen] = useState(false);
  const { menu, homeHref, homeLabel, badgeLabel, navLabel } = props;

  return (
    <>
      <aside className="border-line bg-code sticky top-0 hidden h-screen w-[269px] shrink-0 overflow-y-auto border-r lg:block">
        <SidebarBody {...props} />
      </aside>

      <header className="border-line bg-code sticky top-0 z-40 flex items-center justify-between border-b px-4 py-2 lg:hidden">
        <Link href={homeHref} aria-label={homeLabel} className="text-fg hover:text-fg">
          <Logo size="sm">
            <Badge variant="solid" tone="warning" size="sm">
              {badgeLabel}
            </Badge>
          </Logo>
        </Link>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <IconButton aria-label={menu.open}>
              <MenuIcon />
            </IconButton>
          </DialogTrigger>
          <DrawerContent side="left" aria-describedby={undefined}>
            <DialogPrimitive.Title className="visually-hidden">{navLabel}</DialogPrimitive.Title>
            <DialogClose asChild>
              <IconButton aria-label={menu.close} className="absolute top-2 right-2">
                <CloseIcon />
              </IconButton>
            </DialogClose>
            <SidebarBody {...props} onNavigate={() => setOpen(false)} />
          </DrawerContent>
        </Dialog>
      </header>
    </>
  );
}

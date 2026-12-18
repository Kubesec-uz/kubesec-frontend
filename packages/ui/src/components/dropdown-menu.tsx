"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { DropdownMenu as Menu } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const DropdownMenu = Menu.Root;
export const DropdownMenuGroup = Menu.Group;
export const DropdownMenuRadioGroup = Menu.RadioGroup;

/**
 * Trigger looks from the design:
 * - `select` — "Kurslarim ▾", "Mashhurlari ▾" (44px, 10px radius, #0C1018)
 * - `chip`   — "DEK ▾", "2026 ▾" (small, 8px radius; hit area grown to 44px)
 * - `nav`    — header links with "▾" ("O'rganish ▾")
 * - `bare`   — no box: the admin row menu "•••" (pass `indicator={false}`; hit area grown to 44px)
 */
export const dropdownTriggerVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap font-body transition-colors",
  {
    variants: {
      look: {
        select:
          "min-h-11 rounded-input border border-line-strong bg-surface px-3.5 text-14 text-body hover:border-line-stronger",
        chip: "touch-target rounded-sm border border-line-strong px-3 py-2 text-13 text-body hover:border-line-stronger",
        nav: "text-15 text-body hover:text-fg data-[state=open]:text-fg",
        bare: "touch-target text-body hover:text-fg data-[state=open]:text-fg",
      },
    },
    defaultVariants: { look: "select" },
  },
);

export function DropdownMenuTrigger({
  look,
  indicator = true,
  className,
  children,
  ...props
}: ComponentProps<typeof Menu.Trigger> &
  VariantProps<typeof dropdownTriggerVariants> & {
    /** The "▾" after the label. */
    indicator?: boolean;
  }) {
  return (
    <Menu.Trigger className={cn(dropdownTriggerVariants({ look }), className)} {...props}>
      {children}
      {indicator ? <span aria-hidden="true">▾</span> : null}
    </Menu.Trigger>
  );
}

/**
 * Menu panel: #0C1018 on #2A3242 with the raised shadow (v2.2 Menus board). It grows from the
 * trigger's side and shrinks back on close; focus returns to the trigger (Radix).
 */
export function DropdownMenuContent({
  className,
  sideOffset = 8,
  align = "start",
  ...props
}: ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "border-line-strong bg-surface text-14 text-body shadow-raised motion-popover z-50 min-w-[200px] rounded-md border p-1.5",
          "max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto",
          className,
        )}
        {...props}
      />
    </Menu.Portal>
  );
}

const itemClass =
  "relative flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-sm px-3 text-body outline-none transition-colors duration-fast data-[highlighted]:bg-card data-[highlighted]:text-fg data-[disabled]:opacity-50";

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof Menu.Item>) {
  return <Menu.Item className={cn(itemClass, className)} {...props} />;
}

export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof Menu.RadioItem>) {
  return (
    <Menu.RadioItem className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <Menu.ItemIndicator className="text-accent absolute right-3" aria-hidden="true">
        ✓
      </Menu.ItemIndicator>
    </Menu.RadioItem>
  );
}

export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof Menu.Label>) {
  return (
    <Menu.Label
      className={cn("text-11 tracking-8 text-subtle px-3 pt-2 pb-1 font-semibold", className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator className={cn("bg-line my-1 h-px", className)} {...props} />;
}

"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot, ToggleGroup } from "radix-ui";
import { createContext, useContext, type ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Pill switch between a few options. Styles from the design:
 * - `light`    — CTF period (Hafta / Oy / Barcha vaqt): active = white pill
 * - `warning`  — lesson sidebar (HAMMASI / FAQAT LABLAR): active = amber pill
 * - `gradient` — auth (Kirish / Ro'yxatdan o'tish): active = gradient pill, full width
 * - `chip`     — article tags: separate bordered chips, active = white
 * - `accent`   — playground cluster size (1 node / 3 node / HA): blue track, full width
 */
const rootVariants = cva("flex", {
  variants: {
    variant: {
      light: "w-fit rounded-pill border border-line-strong bg-overlay-panel p-1",
      warning: "w-fit rounded-pill border border-line-strong p-[3px]",
      gradient: "rounded-md border border-line bg-card p-1",
      chip: "flex-wrap gap-2",
      accent: "rounded-input border border-line-accent bg-accent-soft p-[3px]",
    },
  },
  defaultVariants: { variant: "light" },
});

const itemVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-body transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        light:
          "touch-target min-h-[38px] rounded-pill px-4 text-13 font-semibold text-body hover:text-fg data-[state=on]:bg-fg data-[state=on]:text-base",
        warning:
          "touch-target min-h-[34px] rounded-pill px-4 text-12 font-semibold tracking-4 text-body hover:text-fg data-[state=on]:bg-warning data-[state=on]:text-base",
        gradient:
          "min-h-11 flex-1 rounded-[9px] text-14 font-medium text-body hover:text-fg data-[state=on]:rounded-pill data-[state=on]:bg-gradient-cta data-[state=on]:font-semibold data-[state=on]:text-base",
        accent:
          "touch-target flex-1 rounded-sm p-[7px] text-13 text-body hover:text-fg data-[state=on]:bg-line-accent data-[state=on]:font-semibold data-[state=on]:text-fg",
        chip: "touch-target min-h-10 rounded-pill border border-line-strong px-4 text-14 font-medium text-body hover:text-fg data-[state=on]:border-brand data-[state=on]:bg-fg data-[state=on]:text-base",
      },
    },
    defaultVariants: { variant: "light" },
  },
);

type Variant = VariantProps<typeof rootVariants>["variant"];
const VariantContext = createContext<Variant>("light");

export type SegmentedControlProps = Omit<
  ComponentProps<typeof ToggleGroup.Root>,
  "type" | "value" | "defaultValue" | "onValueChange"
> & {
  variant?: Variant;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Accessible name of the group, e.g. "Davr". */
  "aria-label": string;
};

/** Single choice, never empty: clicking the active option keeps it selected. */
export function SegmentedControl({
  variant = "light",
  className,
  onValueChange,
  ...props
}: SegmentedControlProps) {
  return (
    <VariantContext.Provider value={variant}>
      <ToggleGroup.Root
        type="single"
        className={cn(rootVariants({ variant }), className)}
        onValueChange={(next: string) => {
          if (next) onValueChange?.(next);
        }}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function SegmentedControlItem({
  className,
  ...props
}: ComponentProps<typeof ToggleGroup.Item>) {
  const variant = useContext(VariantContext);
  return <ToggleGroup.Item className={cn(itemVariants({ variant }), className)} {...props} />;
}

/** Same look when the options are links (e.g. /login ↔ /register). */
export function SegmentedNav({
  variant = "gradient",
  className,
  ...props
}: ComponentProps<"nav"> & { variant?: Variant }) {
  return (
    <VariantContext.Provider value={variant}>
      <nav className={cn(rootVariants({ variant }), className)} {...props} />
    </VariantContext.Provider>
  );
}

export function SegmentedNavLink({
  active,
  className,
  ...props
}: ComponentProps<typeof Slot.Root> & { active?: boolean }) {
  const variant = useContext(VariantContext);
  return (
    <Slot.Root
      data-state={active ? "on" : "off"}
      aria-current={active ? "page" : undefined}
      className={cn(itemVariants({ variant }), className)}
      {...props}
    />
  );
}

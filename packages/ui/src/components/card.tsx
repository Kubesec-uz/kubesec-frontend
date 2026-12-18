import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Surface container. Tones and radii are the combinations the design uses
 * (see design/source: border + background + radius on every card).
 */
export const cardVariants = cva("border", {
  variants: {
    tone: {
      /** #0C1018 on #2A3242 — the most common card. */
      surface: "border-line-strong bg-surface",
      /** #11151F on #1C2230 — pricing, community events, FAQ, dialogs. */
      raised: "border-line bg-card",
      /** Translucent panel over the dotted hero background (dashboard, CTF, profile). */
      panel: "border-line-strong bg-overlay-panel",
      /** Page-coloured inset card (recommendations, team table). */
      inset: "border-line-strong bg-base",
      /** Blue gradient (certificates, labs promo). */
      accent: "border-line-accent bg-gradient-certificate",
      /** Selected / featured (pricing "Pro", checkout choice). */
      selected: "border-accent bg-accent-soft",
      success: "border-line-success bg-success-soft",
      warning: "border-line-hint bg-warning-soft",
      danger: "border-line-danger bg-danger-soft",
    },
    radius: {
      md: "rounded-md", // 12px
      lg: "rounded-lg", // 14px
      card: "rounded-card", // 16px
      xl: "rounded-xl", // 18px
      large: "rounded-card-large", // 20px
    },
    /**
     * Rises 2px and gains the raised shadow on hover or keyboard focus. Only for cards that are a
     * target themselves (a link card, a plan to pick); a static panel that lifts looks clickable.
     */
    lift: { true: "lift", false: "" },
  },
  defaultVariants: { tone: "surface", radius: "card" },
});

export type CardProps = ComponentProps<"div"> &
  VariantProps<typeof cardVariants> & {
    /** Render as the single child element (e.g. <section>, <a>, <Link>). */
    asChild?: boolean;
  };

export function Card({ className, tone, radius, lift, asChild, ...props }: CardProps) {
  const Comp = asChild ? Slot.Root : "div";
  return <Comp className={cn(cardVariants({ tone, radius, lift }), className)} {...props} />;
}

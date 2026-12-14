import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Status pill. `soft` (tinted background + border) is the admin/table status style;
 * `outline` is the border-only style ("Tasdiqlangan", skill chips); `solid` is the filled
 * pill ("Admin", "Tavsiya etiladi").
 */
export const badgeVariants = cva(
  "inline-flex items-center whitespace-nowrap rounded-badge border font-semibold",
  {
    variants: {
      tone: {
        blue: "",
        green: "",
        warning: "",
        danger: "",
        muted: "",
      },
      variant: {
        soft: "",
        outline: "bg-transparent",
        /** Borderless in the design: the transparent 1px border is taken out of the padding. */
        solid: "border-transparent",
      },
      size: {
        sm: "text-11",
        md: "text-12",
      },
    },
    compoundVariants: [
      { variant: ["soft", "outline"], size: "sm", className: "px-2 py-[3px]" },
      { variant: ["soft", "outline"], size: "md", className: "px-2.5 py-1" },
      { variant: "solid", size: "sm", className: "px-[7px] py-[2px]" },
      { variant: "solid", size: "md", className: "px-[9px] py-[3px]" },
      {
        variant: "soft",
        tone: "blue",
        className: "border-line-accent bg-accent-soft text-accent-hover",
      },
      {
        variant: "soft",
        tone: "green",
        className: "border-line-success bg-success-soft text-green-light",
      },
      {
        variant: "soft",
        tone: "warning",
        className: "border-line-warning bg-warning-soft text-warning",
      },
      {
        variant: "soft",
        tone: "danger",
        className: "border-line-danger bg-danger-soft text-danger",
      },
      { variant: "soft", tone: "muted", className: "border-line-strong bg-card text-muted" },
      { variant: "outline", tone: "blue", className: "border-line-accent text-accent-hover" },
      { variant: "outline", tone: "green", className: "border-line-success text-green-light" },
      { variant: "outline", tone: "warning", className: "border-line-warning text-warning" },
      { variant: "outline", tone: "danger", className: "border-line-danger text-danger" },
      { variant: "outline", tone: "muted", className: "border-line-strong text-muted" },
      { variant: "solid", tone: "blue", className: "bg-brand text-white" },
      { variant: "solid", tone: "green", className: "bg-green text-base" },
      { variant: "solid", tone: "warning", className: "bg-warning text-base" },
      { variant: "solid", tone: "danger", className: "bg-danger-solid text-white" },
      { variant: "solid", tone: "muted", className: "bg-line-strong text-body" },
    ],
    defaultVariants: { tone: "blue", variant: "soft", size: "md" },
  },
);

export type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, variant, size }), className)} {...props} />;
}

/**
 * Square-cornered label: plan on course cards ("PRO", "BEPUL"), content kind ("KURS", "LAB"),
 * catalog cover tags. `color` sets the fill for the solid style (catalog covers use per-tag colours).
 */
export const tagVariants = cva("inline-flex items-center whitespace-nowrap font-semibold", {
  variants: {
    variant: {
      /** "PRO" / "BEPUL" on dashboard cards. */
      accent: "rounded-xs bg-accent-soft px-[9px] py-[5px] text-11 tracking-6 text-accent-pale-alt",
      /** "KURS" / "LAB" on recommendation cards. */
      outline:
        "rounded-xs border border-line-strong px-[9px] py-[5px] text-11 tracking-6 text-body",
      /** Course tags on catalog covers: dark text on a coloured fill. */
      solid: "rounded-xs px-[9px] py-1 text-11 text-base",
    },
    size: {
      sm: "",
      md: "",
    },
  },
  compoundVariants: [
    /** "KURS" on the dashboard continue card. */
    { variant: "outline", size: "md", className: "rounded-sm px-2.5 py-[5px] text-12" },
  ],
  defaultVariants: { variant: "accent", size: "sm" },
});

export type TagProps = ComponentProps<"span"> &
  VariantProps<typeof tagVariants> & {
    /** Fill colour for `variant="solid"` (a token colour value, e.g. "var(--color-accent)"). */
    fill?: string;
  };

export function Tag({ className, variant, size, fill, style, ...props }: TagProps) {
  return (
    <span
      className={cn(tagVariants({ variant, size }), className)}
      style={fill ? { backgroundColor: fill, ...style } : style}
      {...props}
    />
  );
}

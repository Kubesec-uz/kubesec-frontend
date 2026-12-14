import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Every variant carries a 1px border (transparent where the design has none), so a
 * gradient and an outline button of the same size are the same height. Padding values
 * therefore include that border: `py-[11px]` = the design's 12px padding on a borderless button.
 */
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap border bg-origin-border font-body",
    "transition-[filter,background-color,border-color] duration-150",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        /** Blue→green CTA. */
        gradient: "border-transparent bg-gradient-cta font-semibold text-base hover:brightness-110",
        /** The one outline style (agreed): pill, #3A4458 border. */
        outline: "border-line-stronger bg-transparent text-fg hover:border-subtle",
        /** White pill: "DAVOM ETTIRISH →", "ARENAGA KIRISH →". */
        light: "border-transparent bg-fg font-bold tracking-3 text-base hover:bg-nav-active",
        /** Solid green: lab "Keyingi lab →". */
        success: "border-transparent bg-green font-semibold text-base hover:brightness-110",
        /** Outline in danger red: "Yakunlash", "Labni to'xtatish", "O'chirish". */
        "danger-outline": "border-line-danger bg-transparent text-danger hover:border-danger",
        /** Solid red: confirm destructive actions ("Ha, to'xtatish"). */
        "danger-solid":
          "border-transparent bg-danger-solid font-semibold text-white hover:brightness-110",
        /** Not used by any screen; built from tokens for completeness (shown on /ui only). */
        primary: "border-transparent bg-brand font-semibold text-white hover:brightness-110",
        /** Not used by any screen; built from tokens for completeness (shown on /ui only). */
        ghost: "border-transparent bg-transparent text-body hover:bg-card hover:text-fg",
      },
      size: {
        /** 14px text, ≈41px tall. */
        sm: "px-[21px] py-[11px] text-14",
        /** 15px text, ≈42px tall (header register, card CTAs). */
        md: "px-[21px] py-[11px] text-15",
        /** 15px text, 44px tall (most page CTAs). */
        lg: "px-[23px] py-[12px] text-15",
        /** 16px text, ≈51px tall (hero CTAs). */
        xl: "px-[29px] py-[15px] text-16",
        /** 40px tall compact control buttons (admin actions, exam "Yakunlash"). */
        compact: "min-h-10 px-[15px] text-14 font-medium",
        /** Full-width block CTA, 16px text (pricing, auth, course sidebar). */
        block: "w-full p-[14px] text-16",
      },
      shape: {
        pill: "rounded-pill",
        /** 10px corners: lab screen solid buttons. */
        rounded: "rounded-input",
      },
    },
    defaultVariants: { variant: "gradient", size: "lg", shape: "pill" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the single child (e.g. a Next.js <Link>) with button styles. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, shape, asChild, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      // A <button> inside a form defaults to "submit"; make that explicit-only.
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, shape }), className)}
      {...props}
    />
  );
}

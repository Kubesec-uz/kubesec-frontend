import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Every variant carries a 1px border (transparent where the design has none), so a
 * gradient and an outline button of the same size are the same height. Padding values
 * therefore include that border: `py-[11px]` = the design's 12px padding on a borderless button.
 *
 * Hover, pressed and disabled follow the v2.2 FormStates board: the gradient brightens to 1.12
 * with the 4px focus-blue ring on hover and darkens to 0.9 when pressed; outline turns its
 * border blue on a card background; danger goes #EF4444 / #B91C1C. Every button also scales
 * to 0.98 while pressed (not with reduced motion). Only colour, filter and `scale` change, so
 * nothing around a button moves.
 */
export const buttonVariants = cva(
  [
    "relative inline-flex items-center justify-center gap-2 whitespace-nowrap border bg-origin-border font-body",
    "transition-[filter,background-color,border-color,color,scale] duration-fast ease-standard",
    "active:scale-[0.98] motion-reduce:active:scale-100 aria-busy:cursor-progress",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        /** Blue→green CTA. */
        gradient: [
          "glow border-transparent bg-gradient-cta font-semibold text-base",
          "hover:brightness-112 active:brightness-90",
          "disabled:bg-line disabled:bg-none disabled:text-disabled disabled:opacity-100",
        ],
        /** The one outline style (agreed): pill, #3A4458 border. */
        outline: [
          "border-line-stronger bg-transparent text-fg",
          "hover:border-accent hover:bg-card active:bg-line",
          "disabled:opacity-45",
        ],
        /** White pill: "DAVOM ETTIRISH →", "ARENAGA KIRISH →". */
        light:
          "border-transparent bg-fg font-bold tracking-3 text-base hover:bg-nav-active active:brightness-95",
        /** Solid green: lab "Keyingi lab →". */
        success:
          "border-transparent bg-green font-semibold text-base hover:brightness-110 active:brightness-90",
        /** Outline in danger red: "Yakunlash", "Labni to'xtatish", "O'chirish". */
        "danger-outline":
          "border-line-danger bg-transparent text-danger hover:border-danger active:bg-danger-soft",
        /** Solid red: confirm destructive actions ("Ha, to'xtatish"). */
        "danger-solid": [
          "border-transparent bg-danger-solid font-semibold text-white",
          "hover:bg-danger-hover active:bg-danger-pressed",
          "disabled:bg-line disabled:text-disabled disabled:opacity-100",
        ],
        /** Not used by any screen; built from tokens for completeness (shown on /ui only). */
        primary:
          "border-transparent bg-brand font-semibold text-white hover:brightness-110 active:brightness-90",
        /** Not used by any screen; built from tokens for completeness (shown on /ui only). */
        ghost:
          "border-transparent bg-transparent text-body hover:bg-card hover:text-fg active:bg-line",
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
    /**
     * The request this button started is running: a spinner shows, clicks and Enter do nothing,
     * focus stays on the button and its width does not change. Pass `false` (not undefined) while
     * idle on any button that can load, so its markup is the same in both states.
     */
    loading?: boolean;
    /**
     * Shown next to the spinner while loading ("Saqlanmoqda…"). The button is as wide as the wider
     * of its two labels in both states. Leave it out when the loading text would be wider than the
     * label on a button that is not full width: then the spinner replaces the label and the
     * button keeps its name for screen readers, announced as busy.
     */
    loadingText?: ReactNode;
  };

export function Button({
  className,
  variant,
  size,
  shape,
  asChild,
  type,
  loading,
  loadingText,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, shape }), className);
  if (asChild) {
    return (
      <Slot.Root className={classes} onClick={onClick} {...props}>
        {children}
      </Slot.Root>
    );
  }
  const busy = loading === true;
  const guardClick = (event: MouseEvent<HTMLButtonElement>) => {
    // aria-disabled, not disabled: a disabled button drops keyboard focus to <body>.
    if (busy) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      // A <button> inside a form defaults to "submit"; make that explicit-only.
      type={type ?? "button"}
      className={classes}
      // Server-rendered buttons cannot carry a handler: guard only buttons that can load.
      onClick={loading === undefined ? onClick : guardClick}
      {...props}
      {...(busy && { "aria-busy": true, "aria-disabled": true })}
    >
      {loading === undefined ? (
        children
      ) : (
        <LoadingLabel busy={busy} loadingText={loadingText}>
          {children}
        </LoadingLabel>
      )}
    </button>
  );
}

/** Both labels sit in one grid cell, so the cell is as wide as the wider one in either state. */
function LoadingLabel({
  busy,
  loadingText,
  children,
}: {
  busy: boolean;
  loadingText: ReactNode;
  children: ReactNode;
}) {
  const cell = "col-start-1 row-start-1 inline-flex items-center justify-center gap-[inherit]";
  if (loadingText === undefined) {
    return (
      <span className="grid gap-[inherit]">
        <span className={cn(cell, "duration-fast transition-opacity", busy && "opacity-0")}>
          {children}
        </span>
        {busy && (
          <span className={cn(cell, "motion-fade")}>
            <Spinner />
          </span>
        )}
      </span>
    );
  }
  // While idle, an empty box of the spinner's size keeps the width: a hidden spinner would keep
  // turning for nothing.
  return (
    <span className="grid gap-[inherit]">
      <span className={cn(cell, busy && "invisible")}>{children}</span>
      <span className={cn(cell, busy ? "motion-fade" : "invisible")}>
        {busy ? <Spinner /> : <span className="inline-block size-4 shrink-0" />}
        {loadingText}
      </span>
    </span>
  );
}

/** 16px ring in the text colour, so it reads on every variant. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "motion-spin inline-block size-4 shrink-0 rounded-full border-2 border-current border-r-transparent",
        className,
      )}
    />
  );
}

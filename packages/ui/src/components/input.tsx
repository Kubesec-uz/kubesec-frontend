"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { useEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";
import { cn } from "../lib/cn";
import { prefersReducedMotion } from "../motion/media";
import { SearchIcon } from "../icons";

/** The FormStates focus and hover glow: 4px of the accent at 18 %. */
const glow = "shadow-[0_0_0_4px_transparent] focus-visible:shadow-[0_0_0_4px_rgb(96_165_250/0.18)]";

export const inputVariants = cva(
  [
    "w-full rounded-input border border-line-strong px-3.5 font-body text-15 text-body-alt",
    // Only colours change (border, and the glow's colour), so a focused field never moves.
    "transition-[border-color,box-shadow,background-color] duration-fast ease-standard",
    "hover:border-line-stronger focus-visible:border-accent focus-visible:outline-offset-0",
    glow,
    // A <Field> with an error or a success, or aria-invalid on the control itself.
    "aria-[invalid=true]:border-danger! in-data-invalid:border-danger! in-data-valid:border-green-light!",
    "disabled:cursor-not-allowed disabled:border-line-strong disabled:bg-surface disabled:text-disabled",
  ],
  {
    variants: {
      size: {
        /** 48px: admin forms (46px content-box + border in the design). */
        md: "min-h-12",
        lg: "min-h-[50px]",
      },
      tone: {
        /** Page background — settings, contact form, admin forms. */
        base: "bg-base",
        /** Card background — auth, checkout. */
        card: "bg-card",
      },
    },
    defaultVariants: { size: "lg", tone: "base" },
  },
);

export type InputProps = Omit<ComponentProps<"input">, "size"> & VariantProps<typeof inputVariants>;

export function Input({ className, size, tone, ...props }: InputProps) {
  return <input className={cn(inputVariants({ size, tone }), className)} {...props} />;
}

export type TextareaProps = ComponentProps<"textarea"> &
  Pick<VariantProps<typeof inputVariants>, "tone">;

/** Radius unified to 10px like inputs (agreed); the design had 12px in two places. */
export function Textarea({ className, tone, rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(inputVariants({ tone }), "min-h-0 resize-y py-3 leading-[1.6]", className)}
      {...props}
    />
  );
}

/** A native select in the look of the inputs (not in the design; the admin forms need it). */
export function Select({
  className,
  size,
  tone,
  ...props
}: Omit<ComponentProps<"select">, "size"> & VariantProps<typeof inputVariants>) {
  return (
    <select
      className={cn(inputVariants({ size, tone }), "cursor-pointer appearance-auto", className)}
      {...props}
    />
  );
}

/**
 * Label + control, stacked (14px label, 8px gap) — the design wraps every input in its
 * <label>. Pass `hint` / `error` / `success` for text under the control.
 *
 * FormStates: an error turns the border red and shakes the control once (not with reduced
 * motion); a success ("Sinf topildi: …") turns it green with a 12px green line and a ✓ that pops.
 */
export function Field({
  label,
  hint,
  error,
  success,
  className,
  children,
  ...props
}: Omit<ComponentProps<"label">, "children"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  success?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLLabelElement>(null);
  const invalid = Boolean(error);
  useShakeOnError(ref, invalid ? error : null);
  return (
    <label
      ref={ref}
      data-invalid={invalid || undefined}
      data-valid={(!invalid && Boolean(success)) || undefined}
      className={cn("text-14 text-body flex flex-col gap-2", className)}
      {...props}
    >
      {label}
      {children}
      {error ? (
        <span className="text-13 text-danger motion-fade" role="alert">
          {error}
        </span>
      ) : success ? (
        <span
          className="text-12 text-green-light motion-fade flex items-center gap-1.5"
          role="status"
        >
          <span aria-hidden="true" className="motion-pop inline-block">
            ✓
          </span>
          {success}
        </span>
      ) : hint ? (
        <span className="text-13 text-subtle">{hint}</span>
      ) : null}
    </label>
  );
}

const shake: Keyframe[] = [
  { transform: "none" },
  { transform: "translateX(-6px)" },
  { transform: "translateX(6px)" },
  { transform: "translateX(-4px)" },
  { transform: "translateX(4px)" },
  { transform: "none" },
];

/** Shake the field's control each time a new error appears. */
function useShakeOnError(ref: RefObject<HTMLLabelElement | null>, error: ReactNode) {
  // A text error shakes again when the text changes; an element only when the field turns invalid.
  const key =
    error == null || error === false
      ? null
      : typeof error === "string" || typeof error === "number"
        ? String(error)
        : "invalid";
  useEffect(() => {
    const control = ref.current?.querySelector<HTMLElement>(
      "input, textarea, select, [role=group]",
    );
    if (!key || !control?.animate || prefersReducedMotion()) return;
    control.animate(shake, { duration: 320, easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)" });
  }, [ref, key]);
}

const searchVariants = cva(
  [
    "flex min-h-[46px] items-center gap-2 rounded-input border border-line-strong px-3.5 text-subtle",
    "hover:border-line-stronger",
    "has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent",
    "transition-[border-color,box-shadow] duration-fast ease-standard shadow-[0_0_0_4px_transparent]",
    "has-[input:focus-visible]:shadow-[0_0_0_4px_rgb(96_165_250/0.18)]",
  ],
  {
    variants: {
      tone: { surface: "bg-surface", card: "bg-card" },
      size: { md: "[&_input]:text-14", lg: "[&_input]:text-15" },
    },
    defaultVariants: { tone: "surface", size: "md" },
  },
);

export type SearchInputProps = Omit<ComponentProps<"input">, "size" | "type"> &
  VariantProps<typeof searchVariants> & {
    /** Accessible label (visually hidden, as in the design). */
    label: string;
    /** The magnifier sits before the text in most places, after it in the course catalog. */
    iconPosition?: "start" | "end";
    iconSize?: number;
    wrapperClassName?: string;
  };

export function SearchInput({
  label,
  tone,
  size,
  iconPosition = "start",
  iconSize = 16,
  wrapperClassName,
  className,
  ...props
}: SearchInputProps) {
  const icon = <SearchIcon size={iconSize} className="shrink-0" />;
  return (
    <label className={cn(searchVariants({ tone, size }), wrapperClassName)}>
      <span className="visually-hidden">{label}</span>
      {iconPosition === "start" && icon}
      <input
        type="search"
        className={cn(
          "font-body text-body-alt min-w-0 flex-1 border-0 bg-transparent outline-none",
          className,
        )}
        {...props}
      />
      {iconPosition === "end" && icon}
    </label>
  );
}

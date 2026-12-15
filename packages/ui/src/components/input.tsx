import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";
import { SearchIcon } from "../icons";

export const inputVariants = cva(
  [
    "w-full rounded-input border border-line-strong px-3.5 font-body text-15 text-body-alt",
    "transition-colors hover:border-line-stronger focus-visible:border-accent focus-visible:outline-offset-0",
    "disabled:cursor-not-allowed disabled:opacity-50",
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
 * <label>. Pass `hint` / `error` for text under the control.
 */
export function Field({
  label,
  hint,
  error,
  className,
  children,
  ...props
}: Omit<ComponentProps<"label">, "children"> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className={cn("text-14 text-body flex flex-col gap-2", className)} {...props}>
      {label}
      {children}
      {error ? (
        <span className="text-13 text-danger" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="text-13 text-subtle">{hint}</span>
      ) : null}
    </label>
  );
}

const searchVariants = cva(
  [
    "flex min-h-[46px] items-center gap-2 rounded-input border border-line-strong px-3.5 text-subtle",
    "transition-colors hover:border-line-stronger",
    "has-[input:focus-visible]:border-accent has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent",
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

import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** Sizes used by the design (px). */
const SIZES = {
  24: "size-6 text-10",
  26: "size-[26px] text-10",
  34: "size-[34px] text-13",
  36: "size-9 text-13",
  38: "size-[38px] text-14",
  44: "size-11 text-15",
  56: "size-14 text-18",
  60: "size-[60px] text-20",
  96: "size-24 text-34 font-heading font-bold",
} as const;

export type AvatarSize = keyof typeof SIZES;

/**
 * User avatar with initials. One style everywhere (agreed): brand blue, white initials.
 * Without `initials` it renders an empty placeholder disc (the design's author/photo slots).
 */
export function Avatar({
  initials,
  size = 36,
  label,
  placeholderClassName,
  className,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  initials?: string;
  size?: AvatarSize;
  /** Accessible name when the avatar stands alone; omit when the name is shown next to it. */
  label?: string;
  /** Colour of the empty placeholder disc (design: #1E3A8A for authors). */
  placeholderClassName?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        SIZES[size],
        initials ? "bg-brand text-white" : (placeholderClassName ?? "bg-line-accent"),
        className,
      )}
      {...props}
    >
      {initials}
    </span>
  );
}

/**
 * Coloured initials disc for things that are not people: lab environments ("K8", "HA")
 * and teams ("PE", "SO"). Colours come from the item (design data).
 */
export function Monogram({
  children,
  bg,
  fg,
  size = 40,
  className,
}: {
  children: string;
  bg: string;
  fg: string;
  size?: 26 | 40;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        size === 40 ? "text-12 size-10 font-mono" : "text-10 size-[26px]",
        className,
      )}
      style={{ backgroundColor: bg, color: fg }}
    >
      {children}
    </span>
  );
}

import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** Round 44px icon button. `aria-label` is required: icon-only controls need a name. */
export function IconButton({
  className,
  asChild,
  type,
  ...props
}: ComponentProps<"button"> & { "aria-label": string; asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      className={cn(
        "text-body relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border-0 bg-transparent",
        "hover:bg-card hover:text-fg press",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The 8px unread dot on the bell (top 9px, right 10px). Inside <Presence> it fades out when
 * everything has been read (`motion-leave`).
 */
export function IndicatorDot({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-accent motion-leave absolute top-[9px] right-2.5 size-2 rounded-full",
        className,
      )}
      {...props}
    />
  );
}

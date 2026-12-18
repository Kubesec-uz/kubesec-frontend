import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** One grey block of a loading layout. Give it the size of what it stands for. */
export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return (
    <span aria-hidden="true" className={cn("skeleton block rounded-sm", className)} {...props} />
  );
}

/**
 * A loading layout in the shape of the page (SystemStates: skeletons, not spinners). Screen
 * readers hear `label` once; the blocks are hidden from them. Shown only after 300 ms.
 */
export function SkeletonGroup({
  label,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { label: string }) {
  return (
    <div role="status" aria-busy="true" className={cn("skeleton-group", className)} {...props}>
      <span className="visually-hidden">{label}</span>
      {children}
    </div>
  );
}

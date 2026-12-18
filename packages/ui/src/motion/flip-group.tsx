"use client";

import { Slot } from "radix-ui";
import { useRef, type ComponentProps } from "react";
import { useFlip } from "./flip";

/**
 * `useFlip` for a server-rendered list: when `watch` changes (the new order, as one string), the
 * `[data-flip]` items inside slide from their old places to their new ones and new ones fade in.
 */
export function FlipGroup({
  asChild,
  watch,
  ...props
}: ComponentProps<"div"> & { asChild?: boolean; watch: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(ref, [watch]);
  const Comp = asChild ? Slot.Root : "div";
  return <Comp ref={ref} {...props} />;
}

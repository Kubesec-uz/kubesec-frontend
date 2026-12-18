"use client";

import { Slot } from "radix-ui";
import { useRef } from "react";
import { usePlayWhenVisible } from "./play";
import type { StaggerProps } from "./stagger";

/**
 * `<Stagger when="view">`: the children rise one after another like `mount`, and when the group
 * is below the window after hydration they wait, and play when it scrolls into view.
 */
export function StaggerInView({ asChild, ...props }: Omit<StaggerProps, "when">) {
  const ref = useRef<HTMLDivElement>(null);
  usePlayWhenVisible(ref);
  const Comp = asChild ? Slot.Root : "div";
  return <Comp ref={ref} data-stagger="mount" {...props} />;
}

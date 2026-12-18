"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

export const TooltipProvider = TooltipPrimitive.Provider;

/** Small dark label on hover/focus. Not drawn in the design; styled from the tokens. It pops from
 * its trigger's side (`motion-popover`); reduced motion: a fade. */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
  ...props
}: Omit<ComponentProps<typeof TooltipPrimitive.Root>, "children"> & {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
}) {
  return (
    <TooltipPrimitive.Root delayDuration={200} {...props}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={cn(
            "border-line-strong bg-card text-13 text-fg motion-popover z-50 rounded-sm border px-2.5 py-1.5",
            className,
          )}
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-line-strong" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

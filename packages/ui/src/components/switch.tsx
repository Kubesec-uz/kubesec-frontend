"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** 46×26 track, 20px thumb; on = brand blue, off = #3A4458. Hit area grown to 44px. */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "touch-target rounded-pill bg-line-stronger inline-flex h-[26px] w-[46px] shrink-0 items-center p-[3px]",
        "data-[state=checked]:bg-brand press disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="bg-fg duration-base ease-standard block size-5 rounded-full transition-transform data-[state=checked]:translate-x-5 motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  );
}

"use client";

import { RadioGroup } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

/** Choice cards (checkout period and payment method). Selected = blue border on #0C1631. */
export function RadioCardGroup({ className, ...props }: ComponentProps<typeof RadioGroup.Root>) {
  return <RadioGroup.Root className={cn("flex flex-wrap gap-3", className)} {...props} />;
}

export function RadioCard({
  title,
  description,
  className,
  ...props
}: Omit<ComponentProps<typeof RadioGroup.Item>, "children"> & {
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <RadioGroup.Item
      className={cn(
        "border-line-strong bg-surface flex flex-[1_1_200px] flex-col gap-1 rounded-lg border p-[18px] text-left",
        "hover:border-line-stronger transition-colors",
        "data-[state=checked]:border-accent data-[state=checked]:bg-accent-soft",
        className,
      )}
      {...props}
    >
      <span className="text-16 text-fg font-semibold">{title}</span>
      {description ? <span className="text-13 text-subtle">{description}</span> : null}
    </RadioGroup.Item>
  );
}

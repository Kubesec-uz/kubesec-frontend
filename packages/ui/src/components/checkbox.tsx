"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

const boxVariants = cva(
  [
    "flex shrink-0 items-center justify-center border-[1.5px] border-line-stronger bg-transparent text-base",
    "transition-colors disabled:opacity-50",
  ],
  {
    variants: {
      tone: {
        /** Course catalog filters. */
        accent: "data-[state=checked]:border-accent data-[state=checked]:bg-accent",
        /** Lab environment filters. */
        green: "data-[state=checked]:border-green-light data-[state=checked]:bg-green-light",
      },
      size: {
        sm: "size-[19px] text-10",
        md: "size-[21px] text-11",
      },
      shape: {
        square: "rounded-[4px]",
        /** The catalog's "Tarif" group draws round boxes. */
        round: "rounded-full",
      },
    },
    defaultVariants: { tone: "accent", size: "sm", shape: "square" },
  },
);

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> &
  VariantProps<typeof boxVariants>;

export function Checkbox({ className, tone, size, shape, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      className={cn(boxVariants({ tone, size, shape }), className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator aria-hidden="true">✓</CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/**
 * A filter row: box + label, the whole row clickable (catalog 34px rows, lab filter 40px rows;
 * both grow their hit area to 44px). The row is a <label> wrapping the control, so a click
 * anywhere on it, including the enlarged hit area, reaches the control.
 */
export function CheckboxOption({
  label,
  density = "compact",
  tone,
  size,
  shape,
  className,
  ...props
}: Omit<CheckboxProps, "children"> & {
  label: ReactNode;
  density?: "compact" | "comfortable";
}) {
  return (
    <label
      className={cn(
        "touch-target text-15 flex cursor-pointer items-center select-none",
        density === "compact"
          ? "text-body min-h-[34px] gap-2.5"
          : "text-body-alt min-h-10 gap-3 px-1",
        className,
      )}
    >
      <Checkbox tone={tone} size={size} shape={shape} {...props} />
      <span>{label}</span>
    </label>
  );
}

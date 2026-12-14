"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";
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
 * both grow their hit area to 44px).
 */
export function CheckboxOption({
  label,
  density = "compact",
  tone,
  size,
  shape,
  className,
  id,
  ...props
}: Omit<CheckboxProps, "children"> & {
  label: ReactNode;
  density?: "compact" | "comfortable";
}) {
  const autoId = useId();
  const boxId = id ?? autoId;
  return (
    <div
      className={cn(
        "touch-target text-15 flex items-center",
        density === "compact"
          ? "text-body min-h-[34px] gap-2.5"
          : "text-body-alt min-h-10 gap-3 px-1",
        className,
      )}
    >
      <Checkbox id={boxId} tone={tone} size={size} shape={shape} {...props} />
      <label htmlFor={boxId} className="cursor-pointer select-none">
        {label}
      </label>
    </div>
  );
}

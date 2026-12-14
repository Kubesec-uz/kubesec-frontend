"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Checkbox as CheckboxPrimitive, RadioGroup as RadioGroupPrimitive } from "radix-ui";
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
        /** Lab environment filters (18px). */
        xs: "size-[18px] text-11",
        sm: "size-[19px] text-10",
        md: "size-[21px] text-11",
      },
      shape: {
        square: "rounded-[4px]",
        /** The catalog's "Tarif" group draws round boxes (single-select: RadioOption). */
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

/** A single-select filter group (catalog "Tarif"): arrow keys move between its RadioOptions. */
export function RadioOptionGroup(props: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root {...props} />;
}

/** A CheckboxOption row for a RadioOptionGroup: the same box, round, marked ✓ when selected. */
export function RadioOption({
  label,
  value,
  tone,
  size,
  className,
  id,
  disabled,
}: {
  label: ReactNode;
  value: string;
  tone?: VariantProps<typeof boxVariants>["tone"];
  size?: VariantProps<typeof boxVariants>["size"];
  className?: string;
  id?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "touch-target text-15 text-body flex min-h-[34px] cursor-pointer items-center gap-2.5 select-none",
        className,
      )}
    >
      <RadioGroupPrimitive.Item
        id={id}
        value={value}
        disabled={disabled}
        className={boxVariants({ tone, size, shape: "round" })}
      >
        <RadioGroupPrimitive.Indicator aria-hidden="true">✓</RadioGroupPrimitive.Indicator>
      </RadioGroupPrimitive.Item>
      <span>{label}</span>
    </label>
  );
}

"use client";

import { cva } from "class-variance-authority";
import { RadioGroup } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Answer choices for a question (Radix RadioGroup: arrow keys move, one choice).
 * Mono labels, centred. `md` = exam (48px, 12px radius), `sm` = home demo (44px, 10px radius).
 *
 * `result` colours a checked answer after it is graded: the home demo shows green for the
 * right answer and red for a wrong one; the exam only marks the selection (blue).
 */
const optionVariants = cva(
  [
    "w-full border border-line-strong bg-card px-4 text-center font-mono font-medium text-body-alt",
    "transition-colors hover:border-line-stronger disabled:opacity-60",
  ],
  {
    variants: {
      size: {
        sm: "min-h-11 rounded-input px-3.5 text-14",
        md: "min-h-12 rounded-md text-15",
      },
      result: {
        none: "data-[state=checked]:border-accent data-[state=checked]:bg-accent-soft",
        correct: "data-[state=checked]:border-green data-[state=checked]:bg-success-soft",
        wrong: "data-[state=checked]:border-danger data-[state=checked]:bg-danger-soft",
      },
    },
    defaultVariants: { size: "md", result: "none" },
  },
);

export function QuizOptions({
  className,
  ...props
}: ComponentProps<typeof RadioGroup.Root> & { "aria-label"?: string; "aria-labelledby"?: string }) {
  return <RadioGroup.Root className={cn("flex flex-col gap-[14px]", className)} {...props} />;
}

export function QuizOption({
  size,
  result,
  className,
  ...props
}: ComponentProps<typeof RadioGroup.Item> & {
  size?: "sm" | "md";
  result?: "none" | "correct" | "wrong";
}) {
  return <RadioGroup.Item className={cn(optionVariants({ size, result }), className)} {...props} />;
}

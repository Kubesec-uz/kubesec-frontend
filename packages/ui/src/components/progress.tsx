"use client";

import { motion } from "@kubesec/tokens";
import { cva, type VariantProps } from "class-variance-authority";
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { cn } from "../lib/cn";
import { CountUp } from "../motion/count-up";
import { prefersReducedMotion } from "../motion/media";
import { usePlayWhenVisible } from "../motion/play";

const trackVariants = cva("w-full overflow-hidden bg-line", {
  variants: {
    size: { xs: "h-1", sm: "h-[5px]", md: "h-1.5" },
    /** Flush bars sit on a card edge (dashboard cards); rounded bars stand alone. */
    shape: { flush: "", rounded: "rounded-pill" },
  },
  defaultVariants: { size: "md", shape: "rounded" },
});

const fills = {
  accent: "bg-accent",
  gradient: "bg-gradient-cta",
  success: "bg-green-light",
  warning: "bg-warning",
};

export type ProgressBarProps = Omit<ComponentProps<"div">, "children"> &
  VariantProps<typeof trackVariants> & {
    /** 0–100 */
    value: number;
    /** success / warning: cluster load bars (admin labs). */
    fill?: "accent" | "gradient" | "success" | "warning";
    /** Accessible name, e.g. "Kurs progressi". */
    label: string;
    /** Round the end of the fill too (admin labs); elsewhere the design's fill is square. */
    roundedFill?: boolean;
    /** A colour outside `fill`'s four, e.g. a lab track's own (`bg-violet`). */
    fillClassName?: string;
  };

export function ProgressBar({
  value,
  fill = "accent",
  roundedFill,
  fillClassName,
  size,
  shape,
  label,
  className,
  ...props
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn(trackVariants({ size, shape }), className)}
      {...props}
    >
      <Fill pct={pct} className={cn(fills[fill], roundedFill && "rounded-pill", fillClassName)} />
    </div>
  );
}

/**
 * The fill keeps the design's `width`; it grows from the left edge when it first paints
 * (`motion-fill`, a scale), or when it scrolls into view if it starts below the window, and, when
 * the value changes, scales from the old width to the new.
 */
function Fill({ pct, className }: { pct: number; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  usePlayWhenVisible(ref);
  const shown = useRef(pct);
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = pct;
    const fill = ref.current;
    if (!fill || from === pct || pct === 0 || prefersReducedMotion() || !fill.animate) return;
    fill.animate([{ transform: `scaleX(${from / pct})` }, { transform: "scaleX(1)" }], {
      duration: motion.ms.slow * 2,
      easing: motion.easing.enter,
    });
  }, [pct]);
  return (
    <div
      ref={ref}
      className={cn("motion-fill h-full origin-left", className)}
      style={{ width: `${pct}%` }}
    />
  );
}

/**
 * The 36px circle with a percentage used for modules in the lesson sidebar. In the design the
 * ring is a plain 2px border: blue for modules in progress, grey otherwise (not an arc). The
 * number counts up to its value like the bars fill (CountUp: the final value at first paint).
 */
export function ProgressRing({
  value,
  highlighted,
  className,
}: {
  value: number;
  highlighted?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-10 text-body flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-semibold",
        highlighted ? "border-accent" : "border-line-strong",
        className,
      )}
    >
      <CountUp value={value} suffix="%" />
    </span>
  );
}

export type StepState = "done" | "current" | "todo";

/**
 * Question progress: one 4px segment per question (exam: 10, home demo: 8).
 * Done segments are green in the exam and blue in the home demo (`doneColor`).
 */
export function StepProgress({
  steps,
  doneColor = "green",
  label,
  className,
}: {
  steps: StepState[];
  doneColor?: "green" | "accent";
  label: string;
  className?: string;
}) {
  const current = steps.findIndex((s) => s === "current");
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={current === -1 ? steps.filter((s) => s === "done").length : current + 1}
      className={cn("flex gap-[5px]", className)}
    >
      {steps.map((s, i) => (
        <span
          key={i}
          className={cn(
            "rounded-pill h-1 flex-1",
            s === "current" && "bg-accent",
            s === "todo" && "bg-line-strong",
            s === "done" && (doneColor === "green" ? "bg-green-light" : "bg-accent"),
          )}
        />
      ))}
    </div>
  );
}

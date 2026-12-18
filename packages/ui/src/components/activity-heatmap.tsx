"use client";

import { motion } from "@kubesec/tokens";
import { useRef, type CSSProperties } from "react";
import { cn } from "../lib/cn";
import { usePlayWhenVisible } from "../motion/play";

/** 0 = no activity … 3 = most. Colours from the design (#11151F → #1E3A8A → #2563EB → #60A5FA). */
export type ActivityLevel = 0 | 1 | 2 | 3;

const LEVEL_CLASS: Record<ActivityLevel, string> = {
  0: "bg-card",
  1: "bg-line-accent",
  2: "bg-brand",
  3: "bg-accent",
};

/**
 * Grid of day cells. `month` = 7 columns, 6px gap, 4px radius (dashboard);
 * `half-year` = 26 columns, 4px gap, 3px radius (profile).
 *
 * The cells fade in column by column (`motion-fade`, one stagger step per column, half a step
 * in the wider grid so it stays within the entrance limit); below the window, when the grid
 * scrolls in. Reduced motion: shown as they are.
 */
export function ActivityHeatmap({
  levels,
  layout = "month",
  label,
  className,
}: {
  levels: ActivityLevel[];
  layout?: "month" | "half-year";
  /** Text alternative describing the period, e.g. "Dekabr 2026 faolligi". */
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  usePlayWhenVisible(ref);
  const columns = layout === "month" ? 7 : 26;
  const step = layout === "month" ? motion.ms.stagger : motion.ms.stagger / 2;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={cn(
        "grid",
        layout === "month" ? "grid-cols-7 gap-1.5" : "grid-cols-[repeat(26,minmax(0,1fr))] gap-1",
        className,
      )}
    >
      {levels.map((level, i) => (
        <span
          key={i}
          className={cn(
            "motion-fade aspect-square",
            layout === "month" ? "rounded-[4px]" : "rounded-[3px]",
            LEVEL_CLASS[level],
          )}
          style={{ "--ks-delay": `${(i % columns) * step}ms` } as CSSProperties}
        />
      ))}
    </div>
  );
}

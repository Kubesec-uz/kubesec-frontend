import { cn } from "../lib/cn";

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
  return (
    <div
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
            "aspect-square",
            layout === "month" ? "rounded-[4px]" : "rounded-[3px]",
            LEVEL_CLASS[level],
          )}
        />
      ))}
    </div>
  );
}

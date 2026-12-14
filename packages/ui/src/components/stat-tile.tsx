import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Label (11px caps, 0.08em) over a big Space Grotesk value.
 * `boxed` draws the card (exam result, admin, profile); unboxed tiles sit inside a group card (CTF).
 */
export function StatTile({
  label,
  value,
  delta,
  valueTone = "fg",
  size = "lg",
  boxed = true,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  /** Small green line under the value, e.g. "+[N]% bu oy". */
  delta?: ReactNode;
  valueTone?: "fg" | "green";
  /** lg = 26px value, md = 24px value */
  size?: "md" | "lg";
  boxed?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col",
        boxed
          ? "rounded-card border-line-strong bg-surface gap-1.5 border px-5 py-[18px]"
          : "gap-1",
        className,
      )}
    >
      <span className="text-11 tracking-8 text-subtle">{label}</span>
      <span
        className={cn(
          "font-heading font-bold",
          size === "lg" ? "text-26" : "text-24",
          valueTone === "green" ? "text-green-light" : "text-fg",
        )}
      >
        {value}
      </span>
      {delta ? <span className="text-12 text-green-light">{delta}</span> : null}
    </div>
  );
}

/** Icon box + value + caption — the dashboard "UMUMIY FAOLLIK" grid. */
export function IconStat({
  icon,
  value,
  label,
  className,
}: {
  icon: ReactNode;
  value: ReactNode;
  label: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="rounded-input bg-card text-subtle flex size-9 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="flex flex-col">
        <span className="font-heading text-20 text-fg font-bold">{value}</span>
        <span className="text-11 tracking-6 text-subtle">{label}</span>
      </span>
    </div>
  );
}

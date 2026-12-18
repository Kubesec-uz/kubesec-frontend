"use client";

import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn";

export type TerminalTab = { id: string; label: string };

/**
 * Terminal window frame: tab bar on #0C1018 over a #05070C body.
 * `tabStyle="sans"` — "Terminal 1  +" (home, exam); `"mono"` — "terminal  privileged-pod.yaml" (lab).
 */
export function TerminalPanel({
  tabs,
  activeTab,
  onTabChange,
  onAddTab,
  addTabLabel,
  decorativeAdd,
  tabStyle = "sans",
  status,
  children,
  label,
  className,
  bodyClassName,
}: {
  tabs: TerminalTab[];
  /** Accessible name of the tab list, e.g. "Terminallar". */
  label?: string;
  activeTab: string;
  onTabChange?: (id: string) => void;
  /** Shows the "+" button. */
  onAddTab?: () => void;
  /** Accessible name of the "+" button, e.g. "Yangi terminal". */
  addTabLabel?: string;
  /** Show the "+" as decoration only (previews without a working terminal). */
  decorativeAdd?: boolean;
  tabStyle?: "sans" | "mono";
  /** Right side of the bar: "● klaster tayyor", "Labni to'xtatish". */
  status?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const uid = useId();
  return (
    <section className={cn("bg-code flex min-w-0 flex-col", className)}>
      <div
        className={cn(
          "border-line bg-surface flex items-center justify-between border-b",
          tabStyle === "sans" ? "text-13 px-4 py-2.5" : "text-13 px-4",
        )}
      >
        <div className={cn("flex items-center", tabStyle === "sans" ? "gap-3.5" : "gap-0.5")}>
          <div
            role="tablist"
            aria-label={label}
            className={cn("flex items-center", tabStyle === "sans" ? "gap-3.5" : "gap-0.5")}
          >
            {tabs.map((tab, i) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  id={`${uid}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`${uid}-panel`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => onTabChange?.(tab.id)}
                  onKeyDown={(e) => {
                    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                    if (!step) return;
                    e.preventDefault();
                    const next = tabs[(i + step + tabs.length) % tabs.length];
                    if (!next) return;
                    onTabChange?.(next.id);
                    document.getElementById(`${uid}-tab-${next.id}`)?.focus();
                  }}
                  className={cn(
                    "touch-target border-b-2",
                    tabStyle === "sans"
                      ? cn(
                          "pb-0.5",
                          active
                            ? "border-accent text-fg font-semibold"
                            : "text-subtle border-transparent",
                        )
                      : cn(
                          "text-13 px-3.5 py-3 font-mono font-medium",
                          active ? "border-accent text-fg" : "text-subtle border-transparent",
                        ),
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {onAddTab ? (
            <button
              type="button"
              aria-label={addTabLabel}
              onClick={onAddTab}
              className="touch-target text-subtle hover:text-fg"
            >
              +
            </button>
          ) : decorativeAdd ? (
            <span aria-hidden="true" className="text-subtle">
              +
            </span>
          ) : null}
        </div>
        {status}
      </div>
      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${activeTab}`}
        className={cn("flex-1", bodyClassName)}
      >
        {children}
      </div>
    </section>
  );
}

/** "● klaster tayyor" style indicator for the panel bar. */
export function TerminalStatus({
  tone = "green",
  dot = "glyph",
  live = true,
  pulse,
  children,
  className,
}: {
  /** warning: connecting or reconnecting (lab). */
  tone?: "green" | "danger" | "warning";
  /** The dot pulses while something is under way (connecting); reduced motion: still. */
  pulse?: boolean;
  /** Announce changes politely (role=status). Turn off when it is a button's label. */
  live?: boolean;
  /** glyph = "●" character (exam), square = 8px block (home "Labni to'xtatish"), round = 8px dot (lab). */
  dot?: "glyph" | "square" | "round";
  children: ReactNode;
  className?: string;
}) {
  const color = { green: "text-green-light", danger: "text-danger", warning: "text-warning" }[tone];
  const bg = { green: "bg-green", danger: "bg-danger", warning: "bg-warning" }[tone];
  if (dot === "glyph") {
    // The design writes "● klaster tayyor" as one text run.
    return (
      <span className={cn(color, className)} role={live ? "status" : undefined}>
        <span aria-hidden="true">● </span>
        {children}
      </span>
    );
  }
  return (
    <span
      className={cn("flex items-center gap-1.5", color, className)}
      role={live ? "status" : undefined}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2",
          bg,
          dot === "square" ? "rounded-[2px]" : "rounded-full",
          pulse && "motion-pulse",
        )}
      />
      {children}
    </span>
  );
}

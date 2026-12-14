import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Not in the design (no screen shows an empty list); built from the tokens in the style of
 * the 404 page: mono prompt line, heading, muted text, optional action. Used when catalog /
 * article / environment filters match nothing.
 */
export function EmptyState({
  title,
  description,
  command,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Optional terminal-style line, e.g. "kubectl get courses --selector=…". */
  command?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-card border-line-stronger flex flex-col items-center gap-3 border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      {command ? (
        <code className="text-13 text-subtle font-mono">
          <span className="text-accent">$</span> {command}
        </code>
      ) : null}
      <p className="font-heading text-20 text-fg m-0 font-bold">{title}</p>
      {description ? (
        <p className="text-15 text-subtle m-0 max-w-[420px] leading-[1.6]">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

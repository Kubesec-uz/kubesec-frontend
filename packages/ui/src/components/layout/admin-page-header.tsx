import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** Admin page title (30px), subtitle and actions on the right. */
export function AdminPageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3.5", className)}>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-30 text-fg m-0 font-bold">{title}</h1>
        {subtitle ? <span className="text-15 text-muted">{subtitle}</span> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}

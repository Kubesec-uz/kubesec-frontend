import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";

/** One row of the notifications list. Unread rows sit on #0C1631 with a blue dot. */
export function NotificationItem({
  title,
  description,
  date,
  dateTone = "muted",
  unread,
  unreadLabel,
  className,
}: {
  title: ReactNode;
  description: ReactNode;
  date: ReactNode;
  dateTone?: "blue" | "green" | "warning" | "danger" | "muted";
  unread?: boolean;
  /** Screen-reader text for the unread dot, e.g. "O'qilmagan". */
  unreadLabel?: string;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "border-line flex items-center gap-3.5 border-t px-5 py-4 first:border-t-0",
        unread ? "bg-accent-soft" : "bg-transparent",
        className,
      )}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", unread ? "bg-accent" : "bg-line-stronger")}
        aria-hidden={unread ? undefined : true}
        role={unread ? "img" : undefined}
        aria-label={unread ? unreadLabel : undefined}
      />
      <span className="flex flex-1 flex-col gap-[3px]">
        <span className="text-15 text-fg font-medium">{title}</span>
        <span className="text-13 text-subtle">{description}</span>
      </span>
      <Badge tone={dateTone}>{date}</Badge>
    </li>
  );
}

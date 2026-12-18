import type { CSSProperties, ReactNode } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";

/**
 * One row of the notifications list. Unread rows sit on #0C1631 with a blue dot; when a row is
 * read, the dot and the background fade to their read colours.
 */
export function NotificationItem({
  title,
  description,
  date,
  dateTone = "muted",
  unread,
  unreadLabel,
  className,
  style,
}: {
  title: ReactNode;
  description: ReactNode;
  date: ReactNode;
  dateTone?: "blue" | "green" | "warning" | "danger" | "muted";
  unread?: boolean;
  /** Screen-reader text for the unread dot, e.g. "O'qilmagan". */
  unreadLabel?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <li
      style={style}
      className={cn(
        "border-line duration-slow ease-standard flex items-center gap-3.5 border-t px-5 py-4 transition-colors",
        unread ? "bg-accent-soft" : "bg-transparent",
        className,
      )}
    >
      <span
        className={cn(
          "duration-slow ease-standard size-2 shrink-0 rounded-full transition-colors",
          unread ? "bg-accent" : "bg-line-stronger",
        )}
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

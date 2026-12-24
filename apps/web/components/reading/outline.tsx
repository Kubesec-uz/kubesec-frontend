"use client";

import { cn, type OutlineItem } from "@kubesec/ui";
import { useActiveHeading } from "./use-active-heading";

/**
 * "Ushbu sahifada" (Docs.dc.html, right column): the h2 and h3 headings of the text. The one the
 * reader is at is marked as they scroll (`aria-current`, and the accent colour); before the
 * first heading is reached the first is marked, as on the board. Not printed.
 */
export function Outline({
  items,
  label,
  lang,
  className,
}: {
  items: OutlineItem[];
  label: string;
  /** The language of the headings, when it is not the page's. */
  lang?: string;
  className?: string;
}) {
  const active = useActiveHeading(items.map((item) => item.id)) ?? items[0]?.id;
  if (items.length === 0) return null;
  return (
    <nav
      aria-labelledby="toc"
      data-print="hide"
      className={cn("text-14 flex flex-col gap-2.5", className)}
    >
      <span id="toc" className="text-12 text-subtle font-mono font-semibold uppercase">
        {label}
      </span>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? "pl-3" : undefined}>
            <a
              href={`#${item.id}`}
              lang={lang}
              aria-current={item.id === active ? "location" : undefined}
              className={cn(
                "touch-target block wrap-anywhere",
                item.id === active ? "text-accent" : "text-subtle hover:text-body",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

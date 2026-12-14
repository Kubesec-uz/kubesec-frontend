import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { buttonVariants } from "./button";

type PageLink = (
  page: number,
  children: ReactNode,
  props: { className: string; "aria-current"?: "page"; "aria-label"?: string },
) => ReactNode;

/**
 * Numbered pagination (lab environments): "‹ Oldingi  (1)  2  3  Keyingi ›".
 * `renderLink` renders each target (a Next.js <Link> or a <button>), so this stays router-agnostic.
 * Disabled ends render as plain text in the design's disabled grey.
 */
export function Pagination({
  page,
  pageCount,
  renderLink,
  previousLabel,
  nextLabel,
  pageLabel,
  label,
  className,
}: {
  page: number;
  pageCount: number;
  renderLink: PageLink;
  previousLabel: string;
  nextLabel: string;
  /** e.g. (n) => `${n}-sahifa` */
  pageLabel: (n: number) => string;
  /** Accessible name of the nav, e.g. "Sahifalar". */
  label: string;
  className?: string;
}) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  const edge = "touch-target text-14";
  return (
    <nav
      aria-label={label}
      className={cn("text-14 text-body flex items-center justify-center gap-[18px]", className)}
    >
      {page > 1 ? (
        renderLink(page - 1, `‹ ${previousLabel}`, {
          className: cn(edge, "text-body hover:text-fg"),
        })
      ) : (
        <span className="text-disabled" aria-disabled="true">
          ‹ {previousLabel}
        </span>
      )}
      {pages.map((n) =>
        renderLink(n, n, {
          // Only the current page is ringed (34px); the others are plain numbers, as designed.
          className: cn(
            "touch-target text-body",
            n === page
              ? "flex size-[34px] items-center justify-center rounded-full border border-fg"
              : "hover:text-fg",
          ),
          "aria-current": n === page ? "page" : undefined,
          "aria-label": pageLabel(n),
        }),
      )}
      {page < pageCount ? (
        renderLink(page + 1, `${nextLabel} ›`, { className: cn(edge, "text-body hover:text-fg") })
      ) : (
        <span className="text-disabled" aria-disabled="true">
          {nextLabel} ›
        </span>
      )}
    </nav>
  );
}

/**
 * Range + previous/next buttons (admin tables): "1–20 / [N]    ← Oldingi  Keyingi →".
 */
export function PagerSimple({
  summary,
  previous,
  next,
  className,
}: {
  summary: ReactNode;
  /** Usually <Link>s; pass `undefined` to disable. */
  previous?: (className: string) => ReactNode;
  next?: (className: string) => ReactNode;
  className?: string;
}) {
  // 12/22 padding + 1px border in the design: lg height, 22px sides.
  const btn = cn(buttonVariants({ variant: "outline", size: "lg" }), "px-[22px]");
  return (
    <div className={cn("text-14 text-subtle flex items-center justify-between", className)}>
      <span>{summary}</span>
      <div className="flex gap-2.5">
        {previous?.(btn)}
        {next?.(btn)}
      </div>
    </div>
  );
}

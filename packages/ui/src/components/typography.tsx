import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** Mono kicker above headings: "// narxlar", "KUBESEC LABS". */
export function Eyebrow({
  tone = "accent",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: "accent" | "warning" }) {
  return (
    <span
      className={cn(
        "text-13 font-mono",
        tone === "warning" ? "text-warning" : "text-accent",
        className,
      )}
      {...props}
    />
  );
}

/** Small caps label: "UMUMIY FAOLLIK", "OYLIK FAOLLIK" (12px, 600, 0.08em). */
export function Overline({ className, ...props }: ComponentProps<"span">) {
  return (
    <span className={cn("text-12 tracking-8 text-body font-semibold", className)} {...props} />
  );
}

/** Page width wrapper: 1240px max (or 1200 for marketing sections), 24px side padding. */
export function Container({
  width = "page",
  asChild,
  className,
  ...props
}: ComponentProps<"div"> & { width?: "page" | "narrow"; asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp
      className={cn(
        "mx-auto box-content px-6",
        width === "page" ? "max-w-page" : "max-w-narrow",
        className,
      )}
      {...props}
    />
  );
}

/** "★★★★★" in amber, with a real text alternative. */
export function StarRating({
  label,
  className,
}: {
  /** e.g. "5 dan 5 yulduz" */
  label: string;
  className?: string;
}) {
  return (
    <span role="img" aria-label={label} className={cn("text-warning", className)}>
      ★★★★★
    </span>
  );
}

import type { ComponentProps } from "react";
import { cn } from "../../lib/cn";

/**
 * Static, pre-rendered terminal text (home page, lab and exam screens, 404, docs).
 * Compose with the inline helpers below: <Prompt>, <Ok>, <Warn>, <Hl>, <Comment>, <Cursor>.
 *
 * Write column-aligned lines as string literals ({"NAME     STATUS\n"}): Prettier collapses
 * runs of spaces in plain JSX text.
 */
export function TerminalOutput({
  size = "md",
  boxed = false,
  className,
  ...props
}: ComponentProps<"pre"> & {
  /** sm = 13px/1.8, md = 14px/1.75 (lab), lg = 14px/1.8 (exam, 404). */
  size?: "xs" | "sm" | "md" | "lg";
  /** Draw it as a standalone code card (bg #05070C, 1px border, 14px radius). */
  boxed?: boolean;
}) {
  return (
    <pre
      className={cn(
        "text-body m-0 font-mono whitespace-pre-wrap",
        size === "xs" && "text-[13.5px] leading-[1.75]",
        size === "sm" && "text-13 leading-[1.8]",
        size === "md" && "text-14 leading-[1.75]",
        size === "lg" && "text-14 leading-[1.8]",
        boxed && "border-line bg-code rounded-lg border p-[18px]",
        className,
      )}
      {...props}
    />
  );
}

function span(color: string, displayName: string) {
  function Colored({ className, ...props }: ComponentProps<"span">) {
    return <span className={cn(color, className)} {...props} />;
  }
  Colored.displayName = displayName;
  return Colored;
}

/** "student@lab:~$" / "$" */
export const Prompt = span("text-accent", "Prompt");
/** "✓ klaster tayyor" */
export const Ok = span("text-green-light", "Ok");
/** Errors are amber in the design ("Error from server (Forbidden)…"). */
export const Warn = span("text-warning", "Warn");
/** Highlighted value, e.g. "baseline". */
export const Hl = span("text-green-light", "Hl");
/** "# bosh sahifa" */
export const Comment = span("text-subtle", "Comment");
/** Success line in brand green (404 output). */
export const Good = span("text-green", "Good");

/**
 * Blinking-block cursor ("_" on blue): on and off once a second for 5 s, then on (WCAG 2.2.2).
 * Decorative; still when reduced.
 */
export function Cursor() {
  return (
    <span aria-hidden="true" className="bg-accent text-accent motion-blink">
      _
    </span>
  );
}

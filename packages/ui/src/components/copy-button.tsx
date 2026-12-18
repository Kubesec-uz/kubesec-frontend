"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Button, type ButtonProps } from "./button";

export type CopyButtonProps = Omit<ButtonProps, "onClick" | "children" | "asChild" | "loading"> & {
  /** What goes to the clipboard; a function is read at click time (e.g. the page address). */
  text: string | (() => string);
  /** "Havolani nusxalash", "Nusxalash" */
  label: ReactNode;
  /** "Nusxalandi": shown for two seconds and announced once. */
  copiedLabel: string;
  /** After a successful copy, e.g. to show the "Havola nusxalandi" toast. */
  onCopied?: () => void;
};

/**
 * Copies `text` and swaps its label for `copiedLabel` for two seconds. The confirmation is laid
 * over the label instead of replacing it, so the button keeps the width the design gives it.
 */
export function CopyButton({
  text,
  label,
  copiedLabel,
  onCopied,
  variant = "outline",
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    const value = typeof text === "function" ? text() : text;
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      onCopied?.();
    });
  };

  return (
    <>
      <Button variant={variant} data-copied={copied || undefined} onClick={copy} {...props}>
        <span className={cn("inline-flex items-center gap-[inherit]", copied && "invisible")}>
          {label}
        </span>
        {copied && (
          <span className="motion-fade absolute inset-0 grid place-items-center">
            {copiedLabel}
          </span>
        )}
      </Button>
      <span role="status" className="visually-hidden">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}

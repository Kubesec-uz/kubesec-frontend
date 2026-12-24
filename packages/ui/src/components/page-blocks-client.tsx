"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * The copy button of a code or terminal block. The confirmation is laid over the label, so the
 * button keeps its width, and is announced through a polite live region.
 */
export function CopyText({
  text,
  label,
  copiedLabel,
  name,
}: {
  text: string;
  /** "Nusxalash" */
  label: string;
  /** "Nusxalandi" */
  copiedLabel: string;
  /** The accessible name, which says what is copied ("Kodni nusxalash"). */
  name: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <>
      <button
        type="button"
        aria-label={name}
        data-copied={copied || undefined}
        onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true))}
        className="touch-target border-line-strong text-12 text-body hover:border-line-stronger hover:text-fg font-body relative flex-none rounded-sm border bg-transparent px-2.5 py-1 font-medium print:hidden"
      >
        <span className={cn(copied && "invisible")}>{label}</span>
        {copied ? (
          <span className="text-green-light absolute inset-0 grid place-items-center">✓</span>
        ) : null}
      </button>
      <span aria-live="polite" className="visually-hidden">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}

/**
 * Tabs inside a text (the ARIA tabs pattern): the arrow keys, Home and End move between the tabs
 * and open the one they land on, and only the open tab is in the Tab order. Every panel stays in
 * the document: a hidden one is found by the browser's search only when opened, and on paper all
 * of them are printed, each under its label.
 */
export function BlockTabs({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
  const id = useId();
  const [open, setOpen] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight"
        ? open === last
          ? 0
          : open + 1
        : event.key === "ArrowLeft"
          ? open === 0
            ? last
            : open - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setOpen(next);
    buttons.current[next]?.focus();
  };

  return (
    <div className="border-line flex flex-col rounded-md border">
      {/* The strip scrolls sideways inside its box when the labels do not fit. */}
      <div role="tablist" className="border-line flex overflow-x-auto border-b print:hidden">
        {tabs.map((tab, i) => (
          <button
            key={i}
            ref={(element) => {
              buttons.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === open}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === open ? 0 : -1}
            onClick={() => setOpen(i)}
            onKeyDown={onKeyDown}
            className={cn(
              "text-14 font-body min-h-11 flex-none border-b-2 bg-transparent px-4 font-medium whitespace-nowrap -outline-offset-2",
              i === open
                ? "border-accent text-fg"
                : "text-subtle hover:text-body border-transparent",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          data-state={i === open ? "active" : "inactive"}
          // The panel itself takes the focus after its tab: its content may have nothing to focus.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className={cn(
            "min-w-0 flex-col gap-5 p-5 -outline-offset-2 print:flex",
            i === open ? "flex" : "hidden",
          )}
        >
          <p aria-hidden="true" className="text-fg m-0 hidden font-semibold print:block">
            {tab.label}
          </p>
          {tab.content}
        </div>
      ))}
    </div>
  );
}

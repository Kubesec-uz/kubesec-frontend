"use client";

import { AppLink } from "./navigation";
import { Toast as ToastPrimitive } from "radix-ui";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { createFlip } from "../motion/flip";

export type ToastTone = "success" | "error" | "warning" | "info";

export type ToastOptions = {
  tone?: ToastTone;
  title: ReactNode;
  description?: ReactNode;
  /** "Darsga o'tish →", "Qayta urinish", "Uzaytirish": a link or a button under the text. */
  action?: { label: string; href: string } | { label: string; onClick: () => void };
  /** Milliseconds. Default: success and info close after 5 s; errors and warnings stay. */
  duration?: number;
};

type Entry = ToastOptions & { id: number; open: boolean };

/* One store per page, outside React: any client code can call toast(). */
let entries: Entry[] = [];
let lastId = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const noEntries: Entry[] = [];

/** At most three toasts at once (v2.2): a fourth one makes the oldest leave. */
const MAX_OPEN = 3;

/** Shows a toast (newest on top) and returns its id. Needs one <Toaster> on the page. */
export function toast(options: ToastOptions): number {
  const id = ++lastId;
  const leaving = new Set(
    entries
      .filter((entry) => entry.open)
      .slice(MAX_OPEN - 1)
      .map((entry) => entry.id),
  );
  entries = [
    { ...options, id, open: true },
    ...entries.map((entry) => (leaving.has(entry.id) ? { ...entry, open: false } : entry)),
  ];
  emit();
  return id;
}

export function dismissToast(id: number) {
  entries = entries.map((entry) => (entry.id === id ? { ...entry, open: false } : entry));
  emit();
  // Forget it once its exit animation is over (Radix has unmounted it by then).
  setTimeout(() => {
    entries = entries.filter((entry) => entry.id !== id || entry.open);
    emit();
  }, 1000);
}

const defaultDuration = (tone: ToastTone) =>
  tone === "success" || tone === "info" ? 5000 : Infinity;

const tones: Record<ToastTone, { border: string; line: string; icon: ReactNode }> = {
  success: {
    border: "border-line-success",
    line: "bg-green-light",
    icon: <path d="M20 6L9 17l-5-5" />,
  },
  error: {
    border: "border-line-danger",
    line: "bg-danger",
    icon: <path d="M18 6L6 18M6 6l12 12" />,
  },
  warning: {
    border: "border-line-warning",
    line: "bg-warning",
    icon: (
      <>
        <path d="M12 3l10 18H2z" />
        <path d="M12 10v4M12 17.5v.5" />
      </>
    ),
  },
  info: {
    border: "border-line-accent",
    line: "bg-accent-hover",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8v.5" />
      </>
    ),
  },
};

const iconColor: Record<ToastTone, string> = {
  success: "text-green-light",
  error: "text-danger",
  warning: "text-warning",
  info: "text-accent-hover",
};

/**
 * The toasts of the v2.2 Toasts board: top right (mobile: bottom, full width), 380px, card
 * background with the tone's border and icon, newest on top, at most three. Success and info close
 * after 5 s with a line that runs down along the bottom; hovering or focusing the stack, or leaving
 * the window, pauses the timer and the line together (Radix's own pause events). Errors and
 * warnings stay until closed. Toasts slide in from the edge, can be swiped away, and the others
 * slide to their new place (FLIP). F8 moves focus to the stack (Radix); `label` names the region.
 */
export function Toaster({ label, closeLabel }: { label: string; closeLabel: string }) {
  const list = useSyncExternalStore(
    subscribe,
    () => entries,
    () => noEntries,
  );
  const viewport = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = viewport.current;
    if (!root) return;
    const flip = createFlip({ enter: false });
    flip(root);
    const moves = new MutationObserver(() => flip(root));
    moves.observe(root, { childList: true });
    const pause = () => (root.dataset.paused = "");
    const resume = () => delete root.dataset.paused;
    root.addEventListener("toast.viewportPause", pause);
    root.addEventListener("toast.viewportResume", resume);
    return () => {
      moves.disconnect();
      root.removeEventListener("toast.viewportPause", pause);
      root.removeEventListener("toast.viewportResume", resume);
    };
  }, []);

  return (
    <ToastPrimitive.Provider label={label} swipeDirection="right">
      {list.map(({ id, open, tone = "info", title, description, action, duration }) => {
        const lasts = duration ?? defaultDuration(tone);
        return (
          <ToastPrimitive.Root
            key={id}
            data-flip={id}
            open={open}
            onOpenChange={(next) => {
              if (!next) dismissToast(id);
            }}
            duration={lasts}
            type={tone === "error" ? "foreground" : "background"}
            className={cn(
              "bg-card shadow-raised motion-toast relative flex w-full items-start gap-3 overflow-hidden rounded-[14px] border py-3.5 pr-3.5 pl-4",
              tones[tone].border,
            )}
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn("mt-px shrink-0", iconColor[tone])}
            >
              {tones[tone].icon}
            </svg>
            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <ToastPrimitive.Title className="text-14 text-fg font-semibold">
                {title}
              </ToastPrimitive.Title>
              {description ? (
                <ToastPrimitive.Description className="text-13 text-muted leading-[1.5]">
                  {description}
                </ToastPrimitive.Description>
              ) : null}
              {action ? <ToastAction action={action} /> : null}
            </div>
            <ToastPrimitive.Close
              aria-label={closeLabel}
              className="text-subtle hover:text-fg hover:bg-line press -my-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] max-md:w-7"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </ToastPrimitive.Close>
            {Number.isFinite(lasts) ? (
              <span
                aria-hidden="true"
                className={cn("motion-drain absolute inset-x-0 bottom-0 h-0.5", tones[tone].line)}
                style={{ animationDuration: `${lasts}ms` }}
              />
            ) : null}
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport
        ref={viewport}
        label={`${label} ({hotkey})`}
        className={cn(
          // Radix appends each toast to this list when it mounts, so the newest is last in the
          // DOM; column-reverse puts it on top, as the board does (also on mobile).
          "fixed top-4 right-4 z-[60] m-0 flex w-[380px] max-w-[calc(100vw-24px)] list-none flex-col-reverse gap-2.5 p-0 outline-none",
          "max-md:top-auto max-md:right-3 max-md:bottom-4 max-md:left-3 max-md:w-auto",
        )}
      />
    </ToastPrimitive.Provider>
  );
}

function ToastAction({ action }: { action: NonNullable<ToastOptions["action"]> }) {
  const className = "text-13 text-accent hover:text-accent-hover mt-1.5 self-start font-semibold";
  if ("href" in action) {
    return (
      <ToastPrimitive.Action altText={action.label} asChild>
        <AppLink href={action.href} className={className}>
          {action.label}
        </AppLink>
      </ToastPrimitive.Action>
    );
  }
  return (
    <ToastPrimitive.Action
      altText={action.label}
      className={cn(className, "border-0 bg-transparent p-0")}
      onClick={action.onClick}
    >
      {action.label}
    </ToastPrimitive.Action>
  );
}

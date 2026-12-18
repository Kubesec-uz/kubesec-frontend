import type { ComponentProps, ReactNode } from "react";
import { CheckIcon, CrossIcon, SignalIcon } from "../icons";
import { cn } from "../lib/cn";
import { Badge } from "./badge";

/**
 * LabStates board (v2.2): one card per state of a lab session. A header with the lab's name in
 * mono and the state's pill, a body under a 17px title, and the buttons at the bottom right.
 * A new state is a new card: it rises in (`motion-up`), or, for a failure, shakes in place.
 */
export function LabStateCard({
  name,
  status,
  tone,
  title,
  titleId,
  actions,
  entrance = "up",
  children,
  className,
  ...props
}: Omit<ComponentProps<"section">, "title"> & {
  /** The lab's name, e.g. "pod-security-03". */
  name: string;
  /** The pill: "Tayyorlanmoqda", "Faol", "Bajarilmadi"… */
  status: ReactNode;
  tone: "blue" | "green" | "warning" | "danger" | "muted";
  title: ReactNode;
  titleId: string;
  actions?: ReactNode;
  /** How the card comes in: it rises, or (a failed check) it shakes where the last card was. */
  entrance?: "up" | "shake";
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "rounded-card border-line-strong bg-surface overflow-hidden border",
        entrance === "up" ? "motion-up" : "motion-shake",
        className,
      )}
      {...props}
    >
      <div className="border-line flex items-center justify-between gap-3 border-b px-4 py-3">
        <span className="text-14 text-fg truncate font-mono font-semibold">{name}</span>
        <Badge variant="soft" tone={tone} size="md">
          {status}
        </Badge>
      </div>
      <div className="flex flex-col gap-3 px-4 py-[18px]">
        <h2 id={titleId} className="font-heading text-17 text-fg m-0 font-bold">
          {title}
        </h2>
        {children}
      </div>
      {actions ? (
        <div className="border-line flex flex-wrap justify-end gap-2.5 border-t px-4 py-3">
          {actions}
        </div>
      ) : null}
    </section>
  );
}

export type LabConditionState = "done" | "running" | "todo" | "failed";

/**
 * Steps or conditions with their marks: ✓ done, a spinner while running, ○ to come, ✗ failed.
 * A mark that appears pops in; the spinner turns (slowly with reduced motion).
 */
export function LabConditions({
  items,
  labels,
}: {
  items: { text: ReactNode; state: LabConditionState }[];
  /** Screen-reader words for the marks. */
  labels: Record<LabConditionState, string>;
}) {
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {items.map(({ text, state }, i) => (
        <li
          key={i}
          className={cn(
            "text-14 flex items-start gap-2.5",
            state === "todo" ? "text-disabled" : "text-body",
          )}
        >
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
            {state === "done" ? (
              <CheckIcon className="text-green-light motion-pop" />
            ) : state === "failed" ? (
              <CrossIcon className="text-danger motion-pop" />
            ) : (
              <span
                aria-hidden="true"
                className={cn(
                  "size-4 rounded-full border-2",
                  state === "running"
                    ? "border-accent motion-spin border-r-transparent"
                    : "border-line-strong",
                )}
              />
            )}
          </span>
          <span>
            <span className="visually-hidden">{labels[state]}: </span>
            {text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The layer over a terminal whose connection dropped: "Qayta ulanmoqda… (2/5)". */
export function LabReconnecting({ children }: { children: ReactNode }) {
  return (
    <div className="bg-overlay-scrim motion-fade absolute inset-0 z-10 flex items-center justify-center">
      <span
        role="status"
        className="border-line-strong bg-card text-14 text-body flex items-center gap-2.5 rounded-md border px-4 py-3"
      >
        <SignalIcon size={18} className="text-warning motion-pulse" />
        {children}
      </span>
    </div>
  );
}

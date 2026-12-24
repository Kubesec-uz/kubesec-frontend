"use client";

import { Accordion } from "radix-ui";
import {
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn";
import { useBecameTrue } from "../motion/became";
import { useFlip } from "../motion/flip";
import { ProgressRing } from "./progress";

/**
 * Course modules (Radix Accordion, one open at a time, collapsible).
 * - `card`    — course page: each module is a bordered card (14px radius)
 * - `sidebar` — lesson player sidebar: rows with a progress ring, divided by lines
 */
type Variant = "card" | "sidebar";
const VariantContext = createContext<{ variant: Variant; toggled: boolean }>({
  variant: "card",
  toggled: false,
});

/**
 * Opening a module shows its lessons at once; the modules below slide from where they were to
 * where they are now (transforms only, see useFlip) and the lessons fade in. Nothing animates
 * on the first paint, and with reduced motion nothing moves.
 */
export function ModuleAccordion({
  variant = "card",
  className,
  value,
  defaultValue,
  onValueChange,
  ...props
}: Omit<Accordion.AccordionSingleProps, "type" | "collapsible"> & { variant?: Variant }) {
  const root = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue ?? "");
  const [toggled, setToggled] = useState(false);
  useFlip(root, [value ?? own]);
  return (
    <VariantContext.Provider value={{ variant, toggled }}>
      <Accordion.Root
        ref={root}
        type="single"
        collapsible
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          setOwn(next);
          setToggled(true);
          onValueChange?.(next);
        }}
        className={cn("flex flex-col", variant === "card" ? "gap-3.5" : "", className)}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function ModuleItem({
  value,
  title,
  meta,
  progress,
  children,
  className,
}: {
  value: string;
  title: ReactNode;
  /** "3 ta dars" */
  meta: ReactNode;
  /** Sidebar only: module percentage and whether its ring is highlighted. */
  progress?: { value: number; highlighted?: boolean };
  children: ReactNode;
  className?: string;
}) {
  const { variant, toggled } = useContext(VariantContext);
  const card = variant === "card";
  return (
    <Accordion.Item
      value={value}
      data-flip={value}
      className={cn(
        card
          ? "border-line-strong bg-surface overflow-hidden rounded-lg border"
          : // bg-base = the lesson sidebar's own background: a module that slides covers the one above.
            "border-line bg-base flex flex-col border-b",
        className,
      )}
    >
      <Accordion.Header className="m-0">
        <Accordion.Trigger
          className={cn(
            "group flex w-full items-center bg-transparent text-left",
            card ? "min-h-[62px] justify-between gap-3 px-[18px] py-3.5" : "min-h-16 gap-3 p-2.5",
          )}
        >
          {!card && progress ? (
            <ProgressRing value={progress.value} highlighted={progress.highlighted} />
          ) : null}
          <span className={cn("flex flex-col", card ? "gap-[3px]" : "flex-1 gap-0.5")}>
            <span className={cn("text-fg font-semibold", card ? "text-16" : "text-15")}>
              {title}
            </span>
            <span className={cn("text-subtle", card ? "text-13" : "text-12")}>{meta}</span>
          </span>
          {/* The design leaves the chevron in the browser's button font (13.333px Arial); it is
              narrower than Inter's fallback, which gives long titles room for one line. */}
          <span aria-hidden="true" className="text-body font-[Arial,sans-serif] text-[13.333px]">
            <span className="group-data-[state=open]:hidden">⌄</span>
            <span className="hidden group-data-[state=open]:inline">⌃</span>
          </span>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content
        className={cn(
          card ? "border-line border-t" : "flex flex-col gap-0.5 px-1.5 pb-2.5",
          toggled && "motion-fade",
        )}
      >
        {children}
      </Accordion.Content>
    </Accordion.Item>
  );
}

export type LessonKind = "video" | "text" | "lab" | "quiz" | "visual";

const KIND_GLYPH: Record<LessonKind, string> = {
  video: "▶",
  text: "≡",
  lab: ">_",
  quiz: "?",
  visual: "◇",
};
const KIND_COLOR: Record<LessonKind, string> = {
  video: "text-accent",
  text: "text-accent-hover",
  lab: "text-warning",
  quiz: "text-green-light",
  visual: "text-accent",
};

/**
 * A lesson row.
 * - `detail`  — course page syllabus: glyph + title, duration on the right (not a link)
 * - `sidebar` — lesson player: link with glyph disc, ellipsised title, duration, done box;
 *               the current lesson is highlighted
 */
export function LessonListItem({
  kind,
  title,
  duration,
  variant = "detail",
  done,
  current,
  doneLabel,
  asChild,
  children,
  className,
}: {
  kind: LessonKind;
  title: ReactNode;
  duration: ReactNode;
  variant?: "detail" | "sidebar";
  done?: boolean;
  current?: boolean;
  /** Screen-reader text for the done mark, e.g. "Tugatilgan". */
  doneLabel?: string;
  /** Sidebar rows are links: pass the <Link> as the only child with `asChild`. */
  asChild?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  // Marked done while the list is on screen (the lesson just completed): the check is drawn.
  const justDone = useBecameTrue(done);
  if (variant === "detail") {
    return (
      <div
        className={cn(
          "text-14 text-body flex items-center justify-between px-[18px] py-3",
          className,
        )}
      >
        <span className="flex items-center gap-2.5">
          <span aria-hidden="true" className={cn("text-12 font-mono", KIND_COLOR[kind])}>
            {KIND_GLYPH[kind]}
          </span>
          {title}
        </span>
        <span className="text-12 text-subtle font-mono">{duration}</span>
      </div>
    );
  }

  const body = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "bg-card text-11 flex size-7 shrink-0 items-center justify-center rounded-full",
          KIND_COLOR[kind],
        )}
      >
        {KIND_GLYPH[kind]}
      </span>
      <span
        className={cn("text-14 min-w-0 flex-1 truncate", current ? "font-semibold" : "font-normal")}
      >
        {title}
      </span>
      <span className="text-12 text-subtle font-mono">{duration}</span>
      <span
        className={cn(
          "text-10 flex size-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] text-base",
          done ? "border-accent bg-accent" : "border-line-stronger bg-transparent",
          justDone && "motion-check",
        )}
      >
        {done ? <span aria-hidden="true">✓</span> : null}
        {done && doneLabel ? <span className="visually-hidden">{doneLabel}</span> : null}
      </span>
    </>
  );

  const rowClass = cn(
    "flex items-center gap-3 rounded-input p-2.5 text-body-alt hover:bg-card hover:text-body-alt",
    current ? "bg-card" : "bg-transparent",
    className,
  );

  if (asChild && children) {
    // Clone-free slot: the caller's link receives the row layout and content.
    return <SidebarRowLink className={rowClass} current={current} link={children} body={body} />;
  }
  return <div className={rowClass}>{body}</div>;
}

function SidebarRowLink({
  className,
  current,
  link,
  body,
}: {
  className: string;
  current?: boolean;
  link: ReactNode;
  body: ReactNode;
}) {
  if (!isValidElement(link)) return null;
  const el = link as ReactElement<{
    className?: string;
    children?: ReactNode;
    "aria-current"?: string;
  }>;
  return cloneElement(el, {
    className: cn(className, el.props.className),
    "aria-current": current ? "page" : undefined,
    children: body,
  });
}

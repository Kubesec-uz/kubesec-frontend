"use client";

import { motion } from "@kubesec/tokens";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot, Tabs as TabsPrimitive } from "radix-ui";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react";
import { cn } from "../lib/cn";
import { prefersReducedMotion } from "../motion/media";
import { segmentedItem, segmentedTrack, useScrollTrack } from "./segmented-control";

/**
 * Underline tabs (Radix Tabs). Four styles appear in the design:
 * - `section` / lg — home page course tabs (16px, active text white, blue line)
 * - `section` / md — community tabs (15px medium)
 * - `nav` / lg — full-width uppercase strips (dashboard, CTF, profile); active text = line = tone
 * - `nav` / sm — the dashboard's secondary course filter
 * - `pill` — tabs that look like the segmented control's `tabs` pills (LiveLesson chat panel)
 */
const tabsListVariants = cva("flex", {
  variants: {
    variant: {
      section: "",
      nav: "",
      pill: "",
    },
    size: {
      sm: "",
      md: "",
      lg: "",
    },
  },
  compoundVariants: [
    {
      variant: "section",
      size: "lg",
      className: "flex-wrap justify-center border-b border-line-strong",
    },
    { variant: "section", size: ["md", "sm"], className: "gap-1 border-b border-line" },
    // Below 768px the strip scrolls sideways instead of overflowing the page (not in the design).
    {
      variant: "nav",
      size: "lg",
      className: "justify-center gap-10 max-md:justify-start max-md:gap-6 max-md:overflow-x-auto",
    },
    { variant: "nav", size: ["md", "sm"], className: "gap-6" },
  ],
  defaultVariants: { variant: "section", size: "lg" },
});

const tabsTriggerVariants = cva(
  [
    "border-b-2 border-transparent bg-transparent font-body transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
    // Once the list's sliding line is measured it draws the underline instead.
    "in-data-indicator:border-b-transparent!",
  ],
  {
    variants: {
      variant: {
        section:
          "text-subtle hover:text-body data-[state=active]:border-accent data-[state=active]:text-fg",
        nav: "font-semibold text-body hover:text-fg",
        pill: "",
      },
      size: {
        sm: "",
        md: "",
        lg: "",
      },
      tone: {
        accent: "",
        warning: "",
        green: "",
      },
    },
    compoundVariants: [
      { variant: "section", size: "lg", className: "min-h-12 px-[26px] text-16 font-semibold" },
      { variant: "section", size: ["md", "sm"], className: "min-h-11 px-4 text-15 font-medium" },
      { variant: "nav", size: "lg", className: "min-h-[52px] px-1 text-14 tracking-5" },
      // 40px in the design; the hit area is grown to 44px without changing the look.
      {
        variant: "nav",
        size: ["md", "sm"],
        className: "touch-target min-h-10 px-0.5 text-14 tracking-4",
      },
      {
        variant: "nav",
        tone: "accent",
        className: "data-[state=active]:border-accent data-[state=active]:text-accent",
      },
      {
        variant: "nav",
        tone: "warning",
        className: "data-[state=active]:border-warning data-[state=active]:text-warning",
      },
      {
        variant: "nav",
        tone: "green",
        className: "data-[state=active]:border-green-light data-[state=active]:text-green-light",
      },
    ],
    defaultVariants: { variant: "section", size: "lg", tone: "accent" },
  },
);

type TabsStyle = VariantProps<typeof tabsTriggerVariants>;
const TabsStyleContext = createContext<TabsStyle & { switched?: boolean }>({});

const indicatorTones = { accent: "bg-accent", warning: "bg-warning", green: "bg-green-light" };

export function Tabs({
  variant,
  size,
  tone,
  onValueChange,
  ...props
}: ComponentProps<typeof TabsPrimitive.Root> & TabsStyle) {
  // Panels fade in only after the user changed tabs, never on the first paint.
  const [switched, setSwitched] = useState(false);
  return (
    <TabsStyleContext.Provider value={{ variant, size, tone, switched }}>
      <TabsPrimitive.Root
        onValueChange={(value) => {
          setSwitched(true);
          onValueChange?.(value);
        }}
        {...props}
      />
    </TabsStyleContext.Provider>
  );
}

export function TabsList({
  className,
  children,
  ...props
}: ComponentProps<typeof TabsPrimitive.List>) {
  const { variant, size, tone } = useContext(TabsStyleContext);
  const list = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const pill = variant === "pill";
  // Without the line element (pills) the hook does nothing.
  useSlidingLine(list, line);
  useScrollTrack(list, pill);
  const lineTone = variant === "nav" ? indicatorTones[tone ?? "accent"] : "bg-accent";
  return (
    <TabsPrimitive.List
      ref={list}
      data-slot={pill ? "segmented" : undefined}
      className={cn(
        pill
          ? segmentedTrack({ variant: "tabs" })
          : [tabsListVariants({ variant, size }), "relative"],
        className,
      )}
      {...props}
    >
      {children}
      {pill ? null : (
        <span
          ref={line}
          aria-hidden="true"
          hidden
          className={cn(
            "pointer-events-none absolute top-0 left-0 h-0.5 w-px origin-top-left",
            lineTone,
          )}
        />
      )}
    </TabsPrimitive.List>
  );
}

/**
 * One 2px line under the active tab that slides (translate + scaleX) to the next one. The server
 * HTML draws the active tab's own border, which is in the same place: the line replaces it after
 * hydration, so nothing changes on the first paint and the tabs work without JavaScript.
 */
function useSlidingLine(
  listRef: RefObject<HTMLDivElement | null>,
  lineRef: RefObject<HTMLSpanElement | null>,
) {
  useLayoutEffect(() => {
    const list = listRef.current;
    const line = lineRef.current;
    if (!list || !line) return;
    let slide = false;
    const place = () => {
      const active = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
      if (!active) {
        line.hidden = true;
        delete list.dataset.indicator;
        return;
      }
      line.style.transition =
        slide && !prefersReducedMotion()
          ? `transform ${motion.duration.slow} ${motion.easing.standard}`
          : "none";
      const top = active.offsetTop + active.offsetHeight - 2;
      line.style.transform = `translate(${active.offsetLeft}px, ${top}px) scaleX(${active.offsetWidth})`;
      line.hidden = false;
      list.dataset.indicator = "";
    };
    const placeStill = () => {
      slide = false;
      place();
      slide = true;
    };
    placeStill();
    const switches = new MutationObserver(place);
    switches.observe(list, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
    const resizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(placeStill);
    resizes?.observe(list);
    return () => {
      switches.disconnect();
      resizes?.disconnect();
      delete list.dataset.indicator;
    };
  }, [listRef, lineRef]);
}

/** A pill tab is the segmented control's `tabs` item; the others are underlined. */
const triggerClass = (style: TabsStyle) =>
  style.variant === "pill" ? segmentedItem({ variant: "tabs" }) : tabsTriggerVariants(style);

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const { variant, size, tone } = useContext(TabsStyleContext);
  return (
    <TabsPrimitive.Trigger
      data-slot={variant === "pill" ? "segmented-item" : undefined}
      className={cn(triggerClass({ variant, size, tone }), className)}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  const { switched } = useContext(TabsStyleContext);
  return (
    <TabsPrimitive.Content
      className={cn("outline-none", switched && "motion-fade", className)}
      {...props}
    />
  );
}

/**
 * Same look as a tab, for strips whose items are routes (e.g. /play vs /play/servers).
 * Wrap a link: `<TabLink active asChild><Link href="…">…</Link></TabLink>`.
 */
export function TabLink({
  active,
  variant = "nav",
  size = "lg",
  tone = "accent",
  className,
  ...props
}: ComponentProps<typeof Slot.Root> & TabsStyle & { active?: boolean }) {
  return (
    <Slot.Root
      data-state={active ? "active" : "inactive"}
      aria-current={active ? "page" : undefined}
      className={cn("inline-flex items-center", triggerClass({ variant, size, tone }), className)}
      {...props}
    />
  );
}

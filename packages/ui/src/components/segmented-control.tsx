"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot, ToggleGroup } from "radix-ui";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "../lib/cn";

/**
 * Pill switch between a few options. Styles from the design:
 * - `tabs`     — page tabs (Classrooms "Faol / Arxiv", LiveSchedule "Kelgusi darslar /
 *                Yozuvlar", LiveLesson "Chat / Savollar", AdminLive filters): active = light pill
 * - `light`    — CTF period (Hafta / Oy / Barcha vaqt): active = white pill
 * - `warning`  — lesson sidebar (HAMMASI / FAQAT LABLAR): active = amber pill
 * - `gradient` — auth (Kirish / Ro'yxatdan o'tish): active = gradient pill, full width
 * - `chip`     — article tags: separate bordered chips, active = white
 * - `accent`   — playground cluster size (1 node / 3 node / HA): blue track, full width
 * - `brand`    — lab catalogue difficulty (Hammasi / Oson / O'rta / Qiyin): active = blue pill
 * - `track`    — lab catalogue tracks: bordered chips in one row that scrolls, active = light
 *
 * Every item is as wide as its label plus its padding, on one line, 4px from the next one. A row
 * of `tabs`, `light`, `gradient` or `track` pills wider than its place scrolls sideways instead of
 * squeezing them (see `useScrollTrack`); the track's 4px padding holds the focus ring and the 44px
 * hit area, so neither is cut off. `warning`, `accent` and `brand` hold a few fixed short labels
 * and do not scroll (a scrolling track would cut their hit area: 34px pills in a 4px track reach
 * 42px); `chip` wraps onto more lines.
 * `Tabs variant="pill"` draws the same `tabs` look for tabs that switch panels. Tracks carry
 * `data-slot="segmented"` and items `data-slot="segmented-item"` (the browser tests find them so).
 */
const scrolls = [
  "max-w-full overflow-x-auto [scrollbar-width:none]",
  // The edge that hides more items fades out, so the row reads as one that scrolls.
  "data-[overflow=end]:[mask-image:linear-gradient(to_right,#000_calc(100%_-_24px),transparent)]",
  "data-[overflow=start]:[mask-image:linear-gradient(to_left,#000_calc(100%_-_24px),transparent)]",
  "data-[overflow=both]:[mask-image:linear-gradient(to_right,transparent,#000_24px,#000_calc(100%_-_24px),transparent)]",
].join(" ");

export const segmentedTrack = cva("flex", {
  variants: {
    variant: {
      tabs: `w-fit gap-1 rounded-pill border border-line-strong bg-surface p-1 ${scrolls}`,
      light: `w-fit gap-1 rounded-pill border border-line-strong bg-overlay-panel p-1 ${scrolls}`,
      warning: "w-fit gap-1 rounded-pill border border-line-strong p-[3px]",
      gradient: `gap-1 rounded-md border border-line bg-card p-1 ${scrolls}`,
      chip: "flex-wrap gap-2",
      accent: "gap-1 rounded-input border border-line-accent bg-accent-soft p-[3px]",
      brand: "w-fit gap-1 rounded-pill border border-line-strong bg-surface p-1",
      // The negative margin keeps the chips where a plain row would put them.
      track: `-m-1 gap-2 p-1 ${scrolls}`,
    },
  },
  defaultVariants: { variant: "light" },
});

/** `chosen:` is the selected option: `data-state="on"` (toggle group, link) or `"active"` (tab). */
export const segmentedItem = cva(
  [
    "press inline-flex shrink-0 items-center justify-center whitespace-nowrap font-body disabled:opacity-50",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
  ],
  {
    variants: {
      variant: {
        tabs: "touch-target min-h-9 rounded-pill px-3.5 text-14 font-medium text-body hover:text-fg chosen:bg-nav-active chosen:font-semibold chosen:text-base",
        light:
          "touch-target min-h-[38px] rounded-pill px-4 text-13 font-semibold text-body hover:text-fg chosen:bg-fg chosen:text-base",
        warning:
          "touch-target min-h-[34px] rounded-pill px-4 text-12 font-semibold tracking-4 text-body hover:text-fg chosen:bg-warning chosen:text-base",
        gradient:
          "min-h-11 flex-1 rounded-pill px-4 text-14 font-medium text-body hover:text-fg chosen:bg-gradient-cta chosen:font-semibold chosen:text-base",
        accent:
          "touch-target flex-1 rounded-sm p-[7px] text-13 text-body hover:text-fg chosen:bg-line-accent chosen:font-semibold chosen:text-fg",
        chip: "touch-target min-h-10 rounded-pill border border-line-strong px-4 text-14 font-medium text-body hover:text-fg chosen:border-brand chosen:bg-fg chosen:text-base",
        brand:
          "touch-target min-h-[34px] rounded-pill px-3.5 text-13 font-semibold text-body hover:text-fg chosen:bg-brand chosen:text-white",
        track:
          "touch-target min-h-10 rounded-pill border border-line-strong px-4 text-14 font-medium text-body hover:text-fg chosen:border-nav-active chosen:bg-nav-active chosen:text-base",
      },
    },
    defaultVariants: { variant: "light" },
  },
);

/** Room an item needs from a scrolling track's visible edge: the focus ring and the fade. */
const EDGE = 28;
const CHOSEN = '[data-slot="segmented-item"]:is([data-state="on"], [data-state="active"])';

/**
 * For a track that scrolls sideways: the chosen item and the focused one are brought into view
 * (centred, clear of the fade and of the focus ring's edge), and `data-overflow` names the
 * edges that hide more items. The browser's own scroll on focus stops once an item is partly
 * visible, which would leave its ring and half its label cut off. A track that fits does nothing.
 */
export function useScrollTrack(ref: RefObject<HTMLElement | null>, enabled = true) {
  useLayoutEffect(() => {
    const track = ref.current;
    if (!track || !enabled) return;
    const edges = () => {
      const end = track.scrollWidth - track.clientWidth;
      const start = track.scrollLeft > 1;
      const more = track.scrollLeft < end - 1;
      const overflow = start && more ? "both" : start ? "start" : more ? "end" : null;
      if (overflow) track.dataset.overflow = overflow;
      else delete track.dataset.overflow;
    };
    const reveal = (item: Element | null) => {
      if (!(item instanceof HTMLElement) || track.scrollWidth <= track.clientWidth) return;
      const left = track.getBoundingClientRect().left + track.clientLeft;
      const rect = item.getBoundingClientRect();
      if (rect.left - EDGE >= left && rect.right + EDGE <= left + track.clientWidth) return;
      track.scrollLeft += rect.left + rect.width / 2 - (left + track.clientWidth / 2);
    };
    const showChosen = () => reveal(track.querySelector(CHOSEN));
    const showFocused = (event: FocusEvent) =>
      reveal(
        event.target instanceof Element
          ? event.target.closest('[data-slot="segmented-item"]')
          : null,
      );
    showChosen();
    edges();
    track.addEventListener("scroll", edges, { passive: true });
    track.addEventListener("focusin", showFocused);
    const switches = new MutationObserver(showChosen);
    switches.observe(track, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
    const resizes =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            showChosen();
            edges();
          });
    resizes?.observe(track);
    return () => {
      track.removeEventListener("scroll", edges);
      track.removeEventListener("focusin", showFocused);
      switches.disconnect();
      resizes?.disconnect();
      delete track.dataset.overflow;
    };
  }, [ref, enabled]);
}

/** One element, two refs: the component's own and the caller's. */
function bothRefs<T>(own: RefObject<T | null>, theirs: Ref<T> | undefined) {
  return (node: T | null) => {
    own.current = node;
    if (typeof theirs === "function") theirs(node);
    else if (theirs) theirs.current = node;
  };
}

type Variant = VariantProps<typeof segmentedTrack>["variant"];
const VariantContext = createContext<Variant>("light");

export type SegmentedControlProps = Omit<
  ComponentProps<typeof ToggleGroup.Root>,
  "type" | "value" | "defaultValue" | "onValueChange"
> & {
  variant?: Variant;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Accessible name of the group, e.g. "Davr". */
  "aria-label": string;
};

/** Single choice, never empty: clicking the active option keeps it selected. */
export function SegmentedControl({
  variant = "light",
  className,
  onValueChange,
  ref,
  ...props
}: SegmentedControlProps) {
  const track = useRef<HTMLDivElement>(null);
  useScrollTrack(track);
  return (
    <VariantContext.Provider value={variant}>
      <ToggleGroup.Root
        ref={bothRefs(track, ref)}
        type="single"
        data-slot="segmented"
        className={cn(segmentedTrack({ variant }), className)}
        onValueChange={(next: string) => {
          if (next) onValueChange?.(next);
        }}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function SegmentedControlItem({
  className,
  ...props
}: ComponentProps<typeof ToggleGroup.Item>) {
  const variant = useContext(VariantContext);
  return (
    <ToggleGroup.Item
      data-slot="segmented-item"
      className={cn(segmentedItem({ variant }), className)}
      {...props}
    />
  );
}

/**
 * Same look when the options are links: page tabs whose tab is in the address (`tabs`, the
 * default) or the auth switch /login ↔ /register (`gradient`).
 */
export function SegmentedNav({
  variant = "tabs",
  className,
  ref,
  ...props
}: ComponentProps<"nav"> & { variant?: Variant }) {
  const track = useRef<HTMLElement>(null);
  useScrollTrack(track);
  return (
    <VariantContext.Provider value={variant}>
      <nav
        ref={bothRefs(track, ref)}
        data-slot="segmented"
        className={cn(segmentedTrack({ variant }), className)}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function SegmentedNavLink({
  active,
  className,
  ...props
}: ComponentProps<typeof Slot.Root> & { active?: boolean }) {
  const variant = useContext(VariantContext);
  return (
    <Slot.Root
      data-slot="segmented-item"
      data-state={active ? "on" : "off"}
      aria-current={active ? "page" : undefined}
      className={cn(segmentedItem({ variant }), className)}
      {...props}
    />
  );
}

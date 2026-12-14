"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot, Tabs as TabsPrimitive } from "radix-ui";
import { createContext, useContext, type ComponentProps } from "react";
import { cn } from "../lib/cn";

/**
 * Underline tabs (Radix Tabs). Four styles appear in the design:
 * - `section` / lg — home page course tabs (16px, active text white, blue line)
 * - `section` / md — community tabs (15px medium)
 * - `nav` / lg — full-width uppercase strips (dashboard, CTF, profile); active text = line = tone
 * - `nav` / sm — the dashboard's secondary course filter
 */
const tabsListVariants = cva("flex", {
  variants: {
    variant: {
      section: "",
      nav: "",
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
  ],
  {
    variants: {
      variant: {
        section:
          "text-subtle hover:text-body data-[state=active]:border-accent data-[state=active]:text-fg",
        nav: "font-semibold text-body hover:text-fg",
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
const TabsStyleContext = createContext<TabsStyle>({});

export function Tabs({
  variant,
  size,
  tone,
  ...props
}: ComponentProps<typeof TabsPrimitive.Root> & TabsStyle) {
  return (
    <TabsStyleContext.Provider value={{ variant, size, tone }}>
      <TabsPrimitive.Root {...props} />
    </TabsStyleContext.Provider>
  );
}

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  const { variant, size } = useContext(TabsStyleContext);
  return (
    <TabsPrimitive.List className={cn(tabsListVariants({ variant, size }), className)} {...props} />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const style = useContext(TabsStyleContext);
  return <TabsPrimitive.Trigger className={cn(tabsTriggerVariants(style), className)} {...props} />;
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("outline-none", className)} {...props} />;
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
      className={cn(
        "inline-flex items-center",
        tabsTriggerVariants({ variant, size, tone }),
        className,
      )}
      {...props}
    />
  );
}

"use client";

import { Slot } from "radix-ui";
import { useLayoutEffect, useRef, type ComponentProps, type CSSProperties } from "react";
import { isBelowFold, prefersReducedMotion } from "./media";
import { whenVisible } from "./observe";

export type RevealProps = ComponentProps<"div"> & {
  /** Put the behaviour on the single child instead of a wrapping <div>. */
  asChild?: boolean;
  /** Animate the children one after another instead of the element as a whole. */
  stagger?: boolean;
  /** Extra delay in ms before the first item. */
  delay?: number;
};

/**
 * Rises and fades in the first time it scrolls into view. The server's HTML is always visible:
 * only after hydration, and only while the element is still below the window, is it hidden, so
 * nothing that was on screen disappears and nothing flashes. With reduced motion it never hides.
 */
export function Reveal({ asChild, stagger, delay, style, ...props }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion() || !isBelowFold(element)) return;
    element.dataset.reveal = "wait";
    return whenVisible(element, () => {
      element.dataset.reveal = "run";
    });
  }, []);
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp
      ref={ref}
      data-stagger={stagger ? "" : undefined}
      style={delay ? ({ ...style, "--ks-delay": `${delay}ms` } as CSSProperties) : style}
      {...props}
    />
  );
}

"use client";

import { motion } from "@kubesec/tokens";
import { useLayoutEffect, useRef, type DependencyList, type RefObject } from "react";
import { prefersReducedMotion } from "./media";

export type Box = { x: number; y: number };

/**
 * Layout changes without jumps, with transforms only (FLIP). Each call measures the children of
 * `root` that carry `data-flip="<stable key>"`; those that moved since the previous call are drawn
 * at their old place and slide to the new one, and (unless `enter: false`) new ones fade in one
 * after another (`stagger` apart, the 12th and later together, as `<Stagger>` does). The
 * change itself has already happened, so the page never waits for an animation. Positions are
 * relative to `root`, so scrolling between two calls does not count as a move. Reduced motion:
 * nothing moves.
 */
export function createFlip({
  enter = true,
  items = "[data-flip]",
}: {
  enter?: boolean;
  /** Which elements in `root` to follow, e.g. ":scope > [data-flip]" for a list in a list. */
  items?: string;
} = {}) {
  let last: Map<string, Box> | null = null;
  /** `from`: where some items are seen now, instead of their last place (one just dropped). */
  return (root: HTMLElement, from?: Map<string, Box>) => {
    const origin = root.getBoundingClientRect();
    const next = new Map<string, Box>();
    const before = last;
    const animate = before !== null && !prefersReducedMotion();
    let entered = 0;
    for (const item of root.querySelectorAll<HTMLElement>(items)) {
      const box = item.getBoundingClientRect();
      // Its place in the layout: without the item's own transform, such as an entrance still
      // rising or a slide still running.
      const shift = translation(item);
      const now = { x: box.left - shift.x - origin.left, y: box.top - shift.y - origin.top };
      next.set(item.dataset.flip ?? "", now);
      if (!animate || !item.animate) continue;
      const key = item.dataset.flip ?? "";
      const was = from?.get(key) ?? before.get(key);
      if (!was) {
        if (enter) {
          item.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: motion.ms.base,
            delay: motion.ms.fast + Math.min(entered++, 11) * motion.ms.stagger,
            easing: motion.easing.standard,
            fill: "backwards",
          });
        }
        continue;
      }
      const dx = was.x - now.x;
      const dy = was.y - now.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: motion.ms.slow,
        easing: motion.easing.standard,
      });
    }
    last = next;
  };
}

/** How far an element's own transform moves it (none where DOMMatrix is missing: jsdom). */
function translation(element: HTMLElement): Box {
  const transform = getComputedStyle(element).transform;
  if (!transform || transform === "none" || typeof DOMMatrixReadOnly === "undefined")
    return { x: 0, y: 0 };
  const matrix = new DOMMatrixReadOnly(transform);
  return { x: matrix.m41, y: matrix.m42 };
}

/** `createFlip` after each React change of `deps` (the caller says what a change is). */
export function useFlip(container: RefObject<HTMLElement | null>, deps: DependencyList) {
  const flip = useRef<ReturnType<typeof createFlip> | null>(null);
  useLayoutEffect(() => {
    flip.current ??= createFlip();
    if (container.current) flip.current(container.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller says what a change is
  }, deps);
}

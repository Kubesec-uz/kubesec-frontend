"use client";

import { motion } from "@kubesec/tokens";
import { useLayoutEffect, useRef, type DependencyList, type RefObject } from "react";
import { prefersReducedMotion } from "./media";

type Box = { x: number; y: number };

/**
 * Layout changes without jumps, with transforms only (FLIP). After each change of `deps`, the
 * children of `container` that carry `data-flip="<stable key>"` and moved are drawn at their old
 * place and slide to the new one; children that are new fade in. The change itself happens at
 * once, so the page never waits for an animation. Positions are measured relative to the
 * container, so scrolling between two changes does not count as a move. Reduced motion: nothing
 * moves.
 */
export function useFlip(container: RefObject<HTMLElement | null>, deps: DependencyList) {
  const last = useRef<Map<string, Box> | null>(null);
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const next = new Map<string, Box>();
    const before = last.current;
    const animate = before !== null && !prefersReducedMotion();
    for (const item of root.querySelectorAll<HTMLElement>("[data-flip]")) {
      const box = item.getBoundingClientRect();
      const now = { x: box.left - origin.left, y: box.top - origin.top };
      next.set(item.dataset.flip ?? "", now);
      if (!animate) continue;
      const was = before.get(item.dataset.flip ?? "");
      if (!was) {
        item.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: motion.ms.base,
          delay: motion.ms.fast,
          easing: motion.easing.standard,
          fill: "backwards",
        });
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
    last.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller says what a change is
  }, deps);
}

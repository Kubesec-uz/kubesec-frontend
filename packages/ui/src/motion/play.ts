"use client";

import { useLayoutEffect, type RefObject } from "react";
import { isBelowFold, prefersReducedMotion } from "./media";
import { whenNear, whenVisible } from "./observe";

/**
 * For CSS entrances that start with the first paint (a fill, fading cells, typed lines): when
 * the element is below the window after hydration, they go back to their start while nobody
 * sees it (`data-run="wait"`, just before it comes near) and play when it scrolls into view
 * (`data-run="run"`). motion.css says which animations wait. On screen, or with reduced motion,
 * nothing changes.
 */
export function usePlayWhenVisible(ref: RefObject<HTMLElement | null>, enabled = true) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!enabled || !element || prefersReducedMotion() || !isBelowFold(element)) return;
    const stopNear = whenNear(element, () => (element.dataset.run = "wait"));
    const stop = whenVisible(element, () => (element.dataset.run = "run"));
    return () => {
      stopNear();
      stop();
    };
  }, [ref, enabled]);
}

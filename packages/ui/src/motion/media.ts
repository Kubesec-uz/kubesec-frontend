"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the visitor asked for less motion. Safe to call outside React (false on the server). */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.(QUERY).matches;
}

function subscribe(onChange: () => void) {
  if (!window.matchMedia) return () => {};
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The same as a hook; re-renders when the setting changes. The server answers "no". */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}

const noSubscription = () => () => {};

/**
 * False while React hydrates the server's HTML, true afterwards and in components that mount
 * later (a client-side navigation). Lets a component tell "this text was already on screen" from
 * "this is new".
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

/** Whether the element's top edge is below the bottom of the window (nothing of it is visible yet). */
export function isBelowFold(element: Element): boolean {
  return element.getBoundingClientRect().top > window.innerHeight;
}

"use client";

import { cloneElement, isValidElement, type ReactElement } from "react";
import { Presence as RadixPresence } from "radix-ui/internal";

/**
 * Keeps its child in the page while it animates out. The child gets `data-state="open"` or
 * `"closed"`; style both with an animation (e.g. `motion-swap`, `motion-dialog`, or your own
 * keyframes). When `present` turns false the child stays until its exit animation ends, then it
 * is removed; without an animation (reduced motion) it is removed at once.
 *
 * Radix's own Presence does the waiting (the same code as its dialogs and menus; it comes from
 * the `radix-ui/internal` entry of the pinned radix-ui version).
 */
export function Presence({
  present,
  children,
}: {
  present: boolean;
  children: ReactElement<{ "data-state"?: string }>;
}) {
  if (!isValidElement(children)) return null;
  return (
    <RadixPresence.Presence present={present}>
      {cloneElement(children, { "data-state": present ? "open" : "closed" })}
    </RadixPresence.Presence>
  );
}

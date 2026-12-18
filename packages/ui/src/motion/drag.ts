"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import type { Box } from "./flip";
import { prefersReducedMotion } from "./media";

/** How far the pointer must travel before a press on the handle becomes a drag. */
const THRESHOLD = 4;

export type DragReorder = {
  /** A press that did not move: the handle's own action (e.g. open its menu). */
  onTap?: () => void;
  /**
   * The item was dropped at another place. `seen` holds where every item of the list is drawn
   * at that moment (relative to the list), to pass to `createFlip` as its `from`, so they slide
   * on from there to their new places. Until then they keep their transforms; call
   * `releaseDrag(list)` before measuring.
   */
  onDrop: (from: number, to: number, seen: Map<string, Box>) => void;
};

/**
 * Drag to reorder, from a handle's `onPointerDown`. The handle sits in an item with `data-flip`
 * (its key) and the `drag-item` class; the item's siblings with `data-flip` are the list. The
 * item follows the pointer up and down within the list, and the others slide aside to make
 * room. Esc or a cancelled pointer puts everything back. The handle needs `touch-action: none`
 * so a finger drags instead of scrolling. Reduced motion: the item still follows the pointer
 * (it is the user's own movement), the others jump instead of sliding.
 */
export function startDragReorder(event: ReactPointerEvent<HTMLElement>, options: DragReorder) {
  if (event.button !== 0 || !event.isPrimary) return;
  const handle = event.currentTarget;
  const item = handle.closest<HTMLElement>("[data-flip]");
  const list = item?.parentElement;
  if (!item || !list) return;
  // Also keeps the handle's menu from opening on the press (Radix skips a prevented event).
  event.preventDefault();
  handle.setPointerCapture(event.pointerId);

  const items = [...list.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.hasAttribute("data-flip"),
  );
  const from = items.indexOf(item);
  const startY = event.clientY;
  const slide = prefersReducedMotion() ? "" : "transform var(--duration-base) var(--ease-standard)";
  let rects: DOMRect[] = [];
  let step = 0;
  let to = from;
  let dragging = false;

  const begin = () => {
    dragging = true;
    rects = items.map((element) => element.getBoundingClientRect());
    const gap = rects.length > 1 ? rects[1]!.top - rects[0]!.bottom : 0;
    step = rects[from]!.height + gap;
    item.setAttribute("data-dragging", "");
    for (const other of items) if (other !== item) other.style.transition = slide;
  };

  const move = (clientY: number) => {
    const own = rects[from]!;
    // Within the list: from the first item's top to the last one's bottom.
    const dy = Math.min(
      Math.max(clientY - startY, rects[0]!.top - own.top),
      rects.at(-1)!.bottom - own.bottom,
    );
    item.style.transform = `translateY(${dy}px)`;
    // An item is passed once the dragged one's leading edge is past its middle; so at either
    // end of the list every item is passed, whatever their heights.
    const middle = (rect: DOMRect) => rect.top + rect.height / 2;
    const below = rects.filter((rect, i) => i > from && middle(rect) < own.bottom + dy).length;
    const above = rects.filter((rect, i) => i < from && middle(rect) > own.top + dy).length;
    to = from + below - above;
    items.forEach((other, i) => {
      if (other === item) return;
      const shift =
        from < to && i > from && i <= to ? -step : to < from && i >= to && i < from ? step : 0;
      other.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };

  const stop = () => {
    handle.removeEventListener("pointermove", onMove);
    handle.removeEventListener("pointerup", onUp);
    handle.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey, true);
  };

  /** Everything back to where it was, sliding. */
  const putBack = () => {
    item.style.transition = slide;
    for (const element of items) element.style.transform = "";
    // After the slide (a timer: an item already in place sends no transitionend).
    window.setTimeout(() => releaseDrag(list), slide ? 250 : 0);
  };

  const onMove = (pointer: PointerEvent) => {
    if (!dragging && Math.abs(pointer.clientY - startY) < THRESHOLD) return;
    if (!dragging) begin();
    move(pointer.clientY);
  };
  const onUp = () => {
    stop();
    if (!dragging) return options.onTap?.();
    if (to === from) return putBack();
    const origin = list.getBoundingClientRect();
    const seen = new Map<string, Box>();
    for (const element of items) {
      const box = element.getBoundingClientRect();
      seen.set(element.dataset.flip ?? "", { x: box.left - origin.left, y: box.top - origin.top });
    }
    options.onDrop(from, to, seen);
  };
  const onCancel = () => {
    stop();
    if (dragging) putBack();
  };
  const onKey = (key: KeyboardEvent) => {
    if (key.key !== "Escape") return;
    key.preventDefault();
    key.stopPropagation();
    onCancel();
  };

  handle.addEventListener("pointermove", onMove);
  handle.addEventListener("pointerup", onUp);
  handle.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey, true);
}

/** Clears what a drag left on the items of `list`, before they are measured in their new order. */
export function releaseDrag(list: HTMLElement) {
  for (const element of list.querySelectorAll<HTMLElement>(":scope > [data-flip]")) {
    element.style.transform = "";
    element.style.transition = "";
    element.removeAttribute("data-dragging");
  }
}

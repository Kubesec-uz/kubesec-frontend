"use client";

import { useState } from "react";

/**
 * True from the render in which `value` turned true while the component was on screen (a lesson
 * just marked done, a course just finished), and false for a value that was true from the start:
 * a page that opens with the lesson done shows it done, without celebrating it again.
 * State derived during render (React's "storing information from previous renders"), so the
 * first paint of the new state already has its entrance; no flash of the final state.
 */
export function useBecameTrue(value: boolean | undefined): boolean {
  const [previous, setPrevious] = useState(Boolean(value));
  const [became, setBecame] = useState(false);
  if (previous !== Boolean(value)) {
    setPrevious(Boolean(value));
    setBecame(Boolean(value));
  }
  return became;
}

"use client";

import { useEffect, useState } from "react";

/** A heading counts as reached once its top is this far from the top of the window. */
const LINE = 96;

/**
 * The heading the reader is at: the last of `ids` whose top has passed a line a little below
 * the top of the window, or `null` above the first one. At the end of the page the last heading
 * on the screen is taken, since a short last section never reaches the line. Read on scroll and
 * resize, once per frame.
 */
export function useActiveHeading(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(" ");

  useEffect(() => {
    const headings = key
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((element) => element !== null);
    if (headings.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const page = document.documentElement;
      const atEnd = window.innerHeight + window.scrollY >= page.scrollHeight - 2;
      const line = atEnd && window.scrollY > 0 ? window.innerHeight : LINE;
      let current: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > line) break;
        current = heading.id;
      }
      setActive(current);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [key]);

  return active;
}

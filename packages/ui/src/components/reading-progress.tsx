"use client";

import { useEffect, useRef } from "react";
import { cn } from "../lib/cn";

/**
 * A thin bar across the top of the window that fills as the reader goes through the element it
 * is placed in (an article, a docs page): empty while its top is in view, full when its end is.
 * Place it inside that element; being fixed, it takes no room there. It follows the scroll, so it
 * moves only when the reader does (nothing to reduce), and it is decorative (`aria-hidden`).
 * The server draws it empty; content shorter than the window leaves it empty.
 */
export function ReadingProgress({ className }: { className?: string }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = bar.current;
    const content = element?.parentElement;
    if (!element || !content) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = content.getBoundingClientRect();
      const total = box.height - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -box.top / total)) : 0;
      element.style.transform = `scaleX(${progress})`;
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(content);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div
      ref={bar}
      aria-hidden="true"
      className={cn(
        "bg-gradient-cta pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left [transform:scaleX(0)] print:hidden",
        className,
      )}
    />
  );
}

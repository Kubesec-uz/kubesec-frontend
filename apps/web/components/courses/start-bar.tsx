"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CONTENT_LANG, type ContentLang } from "@/lib/content-lang";

/**
 * The course page's start bar: the course title and its own enrol button at the bottom of the
 * window. It slides up once the course header (`watch.hero`) has scrolled away and goes again
 * while the page's own button (`watch.start`) or the footer is in view, so it never covers them
 * and never doubles a button the reader can already see. Closed, it is hidden from everyone
 * (`inert`, and `visibility` after the slide). The server draws it closed.
 */
export function StartBar({
  label,
  title,
  lang = CONTENT_LANG,
  watch,
  children,
}: {
  /** The region's name for screen readers. */
  label: string;
  title: string;
  /** The language of the course's title. */
  lang?: ContentLang;
  /** Element ids: the course header and the page's own button. */
  watch: { hero: string; start: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const hero = document.getElementById(watch.hero);
    const start = document.getElementById(watch.start);
    const footer = document.querySelector("footer");
    if (!hero || !start) return;
    const inView = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) inView.set(entry.target, entry.isIntersecting);
      const heroPast = !inView.get(hero) && hero.getBoundingClientRect().bottom <= 0;
      setOpen(heroPast && !inView.get(start) && !(footer && inView.get(footer)));
    });
    for (const element of [hero, start, footer]) if (element) observer.observe(element);
    return () => observer.disconnect();
  }, [watch.hero, watch.start]);

  return (
    <div
      role="region"
      aria-label={label}
      data-state={open ? "open" : "closed"}
      inert={!open}
      className="slide-bar border-line-strong bg-surface shadow-floating fixed inset-x-0 bottom-0 z-40 border-t"
    >
      <div className="max-w-page mx-auto box-content flex items-center justify-between gap-4 px-6 py-3">
        <span lang={lang} className="text-16 text-fg min-w-0 truncate font-semibold">
          {title}
        </span>
        {children}
      </div>
    </div>
  );
}

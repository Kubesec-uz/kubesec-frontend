"use client";

import { useEffect, useRef, useState } from "react";
import { useActiveHeading } from "@/components/reading/use-active-heading";
import { saveReadingAnchor } from "@/lib/actions/learning";

/** How long the reader stays at a heading before it is saved as the place to come back to. */
const SAVE_AFTER_MS = 1500;

/**
 * "Resume where you left" for a text lesson. On open the page is at the heading saved last time
 * (`anchor`), unless the address names another one (`#…`), and a line at the bottom of the
 * window says so and offers the start. The focus is never moved. As the reader passes headings,
 * the one they are at is saved after a short stay.
 *
 * The line is fixed to the window and comes in the server's HTML, so it moves nothing on the
 * page; the jump is immediate (no smooth scrolling to reduce).
 */
export function LessonResume({
  lessonId,
  headings,
  anchor,
  labels,
}: {
  lessonId: string;
  /** The anchors of the text's headings, in order. */
  headings: string[];
  /** The heading saved last time, if the text still has it. */
  anchor: string | null;
  labels: { resume: string; start: string; close: string };
}) {
  const active = useActiveHeading(headings);
  const saved = useRef(anchor);
  const [hint, setHint] = useState(anchor !== null);

  useEffect(() => {
    if (!anchor) return;
    // An address with its own anchor wins; the line would then say something untrue.
    if (window.location.hash) {
      const frame = requestAnimationFrame(() => setHint(false));
      return () => cancelAnimationFrame(frame);
    }
    document.getElementById(anchor)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [anchor]);

  useEffect(() => {
    if (!active || active === saved.current) return;
    const timer = setTimeout(() => {
      saved.current = active;
      void saveReadingAnchor(lessonId, active);
    }, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [active, lessonId]);

  if (!hint) return null;
  return (
    <div
      aria-live="polite"
      data-print="hide"
      data-resume-hint=""
      className="border-line-strong bg-card text-14 text-body fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-[520px] flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border px-4 py-3 shadow-lg"
    >
      <span>{labels.resume}</span>
      <span className="flex items-center gap-4">
        <button
          type="button"
          className="touch-target text-accent hover:text-accent-hover bg-transparent font-medium underline"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "instant" });
            setHint(false);
          }}
        >
          {labels.start}
        </button>
        <button
          type="button"
          aria-label={labels.close}
          className="touch-target text-subtle hover:text-fg bg-transparent"
          onClick={() => setHint(false)}
        >
          ✕
        </button>
      </span>
    </div>
  );
}

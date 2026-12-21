"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { isBelowFold, prefersReducedMotion, useHydrated } from "./media";
import { whenNear, whenVisible } from "./observe";

export type CountUpProps = Omit<ComponentProps<"span">, "children"> & {
  value: number;
  /** Where counting starts: a total that grows (points before and after a lesson). Default 0. */
  from?: number;
  /** Digits after the decimal sign ("4,8" in Uzbek and Russian, "4.8" in English). */
  decimals?: number;
  /**
   * The Intl tag of the page's language ("uz-Latn-UZ", "ru-RU", "en-GB"), for the digit grouping
   * and the decimal sign. Without it: "12 400" and "4,8", as Uzbek writes them.
   */
  locale?: string;
  prefix?: string;
  suffix?: string;
  /** Milliseconds; the default ends well within the entrance limit. */
  duration?: number;
};

/** "12 400" (uz, ru) or "12,400" (en) with `locale`; without one, Uzbek's "12 400". */
export function formatCount(value: number, decimals = 0, locale?: string): string {
  if (locale) {
    // Uzbek numbers are Russian's, and browsers may have no Uzbek data (@kubesec/i18n format.ts).
    return new Intl.NumberFormat(locale.startsWith("uz") ? "ru-RU" : locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole = "0", fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (value < 0 ? "−" : "") + grouped + (fraction ? `,${fraction}` : "");
}

/**
 * A number that counts up from 0 (or `from`) when it comes into view. The server renders the final value,
 * so readers without JavaScript, screen readers and the first paint all have it. A number that
 * was already on screen when the page loaded stays as it is; one below the window, or one that
 * appears after a client-side navigation, counts. Reduced motion: the final value only.
 */
export function CountUp({
  value,
  from = 0,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 900,
  locale,
  ...props
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // At the first render: true when this mounts after hydration (new on screen).
  const mountedLate = useRef(useHydrated());
  useLayoutEffect(() => {
    const text = ref.current?.firstChild;
    if (!(text instanceof Text)) return;
    const show = (n: number) => {
      text.nodeValue = prefix + formatCount(n, decimals, locale) + suffix;
    };
    // The value React rendered: when the value changes, the previous run's cleanup has just
    // written the previous one back (React updates the text before it cleans up).
    show(value);
    if (prefersReducedMotion()) return;
    if (!mountedLate.current && !isBelowFold(text.parentElement!)) return;
    const element = text.parentElement!;
    let frame = 0;
    // A new number on screen starts at 0 before its first paint; one below the window keeps its
    // value (for screen readers that read ahead) until it is about to scroll in.
    if (mountedLate.current && !isBelowFold(element)) show(from);
    const stopNear = whenNear(element, () => show(from));
    const stop = whenVisible(element, () => {
      // One clock: the frames' own timestamps (a paused or slowed timeline holds them back, and
      // mixing in performance.now() would give negative progress).
      let start = -1;
      const tick = (now: number) => {
        if (start < 0) start = now;
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        show(from + (value - from) * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      show(from);
      frame = requestAnimationFrame(tick);
    });
    return () => {
      stopNear();
      stop();
      cancelAnimationFrame(frame);
      show(value);
    };
  }, [value, from, decimals, prefix, suffix, duration, locale]);
  return (
    <span ref={ref} {...props}>
      {prefix + formatCount(value, decimals, locale) + suffix}
    </span>
  );
}

"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { isBelowFold, prefersReducedMotion, useHydrated } from "./media";
import { whenNear, whenVisible } from "./observe";

export type CountUpProps = Omit<ComponentProps<"span">, "children"> & {
  value: number;
  /** Digits after the comma (Uzbek uses a decimal comma: "4,8"). */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Milliseconds; the default ends well within the entrance limit. */
  duration?: number;
};

/** "12 400", the grouping of formatNumber (@kubesec/api-client/format). */
export function formatCount(value: number, decimals = 0): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole = "0", fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (value < 0 ? "−" : "") + grouped + (fraction ? `,${fraction}` : "");
}

/**
 * A number that counts up from 0 when it comes into view. The server renders the final value,
 * so readers without JavaScript, screen readers and the first paint all have it. A number that
 * was already on screen when the page loaded stays as it is; one below the window, or one that
 * appears after a client-side navigation, counts. Reduced motion: the final value only.
 */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 900,
  ...props
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // At the first render: true when this mounts after hydration (new on screen).
  const mountedLate = useRef(useHydrated());
  useLayoutEffect(() => {
    const text = ref.current?.firstChild;
    if (!(text instanceof Text) || prefersReducedMotion()) return;
    if (!mountedLate.current && !isBelowFold(text.parentElement!)) return;
    const show = (n: number) => {
      text.nodeValue = prefix + formatCount(n, decimals) + suffix;
    };
    const element = text.parentElement!;
    let frame = 0;
    // A new number on screen starts at 0 before its first paint; one below the window keeps its
    // value (for screen readers that read ahead) until it is about to scroll in.
    if (mountedLate.current && !isBelowFold(element)) show(0);
    const stopNear = whenNear(element, () => show(0));
    const stop = whenVisible(element, () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        show(value * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      show(0);
      frame = requestAnimationFrame(tick);
    });
    return () => {
      stopNear();
      stop();
      cancelAnimationFrame(frame);
      show(value);
    };
  }, [value, decimals, prefix, suffix, duration]);
  return (
    <span ref={ref} {...props}>
      {prefix + formatCount(value, decimals) + suffix}
    </span>
  );
}

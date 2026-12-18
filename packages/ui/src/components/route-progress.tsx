"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../motion/media";

/** Longest wait before the bar gives up (a navigation that never lands, e.g. a failed request). */
const GIVE_UP_MS = 15_000;
/** Matches --duration-base and --ease-enter (@kubesec/tokens motion.json). */
const FADE = { duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" } as const;

type Bar = { start: () => void };
let mounted: Bar | null = null;

/**
 * Tells the bar that a client-side navigation began. Called from the apps'
 * instrumentation-client.ts (Next's `onRouterTransitionStart`), so it covers links,
 * router.push() and Back/Forward, and never starts for a click whose handler stopped the
 * navigation. A move within the same page (only the #hash changes) shows nothing.
 */
export function startRouteProgress(url: string) {
  if (typeof window === "undefined") return;
  const next = new URL(url, window.location.href);
  const here = window.location;
  if (next.origin !== here.origin) return;
  if (next.pathname === here.pathname && next.search === here.search) return;
  mounted?.start();
}

/**
 * The thin bar at the top of the window while the next page loads, then a short fade of the new
 * page's <main>. Mount once in the root layout, inside <Suspense> (it reads the search params).
 * Decorative: screen readers are not told; Next announces the new page itself.
 */
export function RouteProgress() {
  const bar = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const last = useRef({ pathname, search });

  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      // From any state, begin again at zero: drop the transition, then let the new one run.
      element.dataset.state = "idle";
      void element.offsetWidth;
      element.dataset.state = "loading";
      clearTimeout(giveUp);
      giveUp = setTimeout(() => finish(element), GIVE_UP_MS);
    };
    // After the bar has faded out, put it back to zero without a transition.
    const rest = (event: TransitionEvent) => {
      if (event.propertyName === "opacity" && element.dataset.state === "done") {
        element.dataset.state = "idle";
      }
    };
    element.addEventListener("transitionend", rest);
    mounted = { start };
    return () => {
      clearTimeout(giveUp);
      element.removeEventListener("transitionend", rest);
      if (mounted?.start === start) mounted = null;
    };
  }, []);

  useEffect(() => {
    const before = last.current;
    if (before.pathname === pathname && before.search === search) return;
    last.current = { pathname, search };
    if (bar.current) finish(bar.current);
    if (before.pathname !== pathname) fadeIn(document.querySelector("main"));
  }, [pathname, search]);

  return (
    <div
      ref={bar}
      aria-hidden="true"
      data-state="idle"
      className="route-progress bg-gradient-cta pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5"
    />
  );
}

function finish(element: HTMLElement) {
  if (element.dataset.state === "loading") element.dataset.state = "done";
}

/** The new page arrives with a short fade (opacity only; reduced motion: none). */
function fadeIn(main: Element | null) {
  if (!main || prefersReducedMotion() || typeof main.animate !== "function") return;
  main.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
}

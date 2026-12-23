"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** How often the monitor reads again while the event runs. */
const EVERY_MS = 5000;

/**
 * Reads the monitor's data again every five seconds while the tab is visible. Only the server
 * components are fetched anew: what an administrator is typing in a form stays.
 */
export function MonitorRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

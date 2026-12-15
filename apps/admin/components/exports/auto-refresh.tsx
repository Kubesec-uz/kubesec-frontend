"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Loads the page's data again every two seconds, while something on it is still running. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

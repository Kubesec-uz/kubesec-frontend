"use client";

import { useEffect, useRef, useState } from "react";

/** Pauses before each question: about 4.5 s in all, well past the API's usual second. */
const PAUSES = [300, 600, 1200, 2400];

/**
 * For what the API does shortly after an action (points credited, a certificate issued): asks
 * `read` a few times, with growing pauses, until `accept` takes the answer. Gives `undefined`
 * while it waits, the answer when it came, and `null` when nothing came in time. Starts when `on`
 * turns true; later changes of `read` and `accept` are used without starting again.
 */
export function useEventually<T>(
  on: boolean,
  read: () => Promise<T | null>,
  accept: (value: T) => boolean = () => true,
): T | null | undefined {
  const [answer, setAnswer] = useState<T | null | undefined>(undefined);
  const latest = useRef({ read, accept });
  useEffect(() => {
    latest.current = { read, accept };
  });
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    let timer = 0;
    const ask = async (attempt: number) => {
      const value = await latest.current.read().catch(() => null);
      if (stopped) return;
      if (value !== null && latest.current.accept(value)) return setAnswer(value);
      if (attempt + 1 === PAUSES.length) return setAnswer(null);
      timer = window.setTimeout(() => void ask(attempt + 1), PAUSES[attempt + 1]);
    };
    timer = window.setTimeout(() => void ask(0), PAUSES[0]);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [on]);
  return answer;
}

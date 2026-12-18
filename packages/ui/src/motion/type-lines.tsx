"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { isBelowFold, prefersReducedMotion } from "./media";
import { whenNear, whenVisible } from "./observe";

/**
 * A command typed after a prompt, or output that appears at once. Times are milliseconds from
 * the start of the animation; leave them out to have them follow each other.
 */
export type TypeLine =
  | { command: string; prompt?: ReactNode; at?: number; typeMs?: number }
  | { output: ReactNode; at?: number };

export type TypeLinesProps = {
  lines: TypeLine[];
  /** The prompt before commands that bring none ("student@lab:~$"). */
  prompt?: ReactNode;
  /** Delay of the first command, in ms. */
  start?: number;
  /** Typing speed for commands without `typeMs`. */
  charsPerSecond?: number;
  /** End with a prompt and a blinking cursor (`at`: when the prompt appears). */
  cursor?: boolean | { at: number };
  /** `mount`: plays from the first paint. `visible`: plays when scrolled into view. */
  play?: "mount" | "visible";
  className?: string;
};

type Timed = { line: TypeLine; at: number; typeAt: number; typeMs: number };

/**
 * Times of each line, in the reference's rhythm: a later prompt appears 100 ms before its command
 * is typed, output 100 ms after the typing ends, the next prompt 700 ms after the output.
 * A command's `at` is when its typing starts; an output's `at` is when it appears.
 */
function schedule(lines: TypeLine[], start: number, cps: number): { timed: Timed[]; end: number } {
  let t = start;
  const timed = lines.map((line, i) => {
    if ("command" in line) {
      const typeAt = line.at ?? (i === 0 ? t : t + 100);
      const typeMs = line.typeMs ?? Math.round((line.command.length / cps) * 1000);
      t = typeAt + typeMs + 100;
      return { line, at: typeAt - 100, typeAt, typeMs };
    }
    const at = line.at ?? t;
    t = at + 700;
    return { line, at, typeAt: at, typeMs: 0 };
  });
  return { timed, end: t - 400 };
}

const ms = (n: number) => `${Math.round(n)}ms`;

/**
 * Terminal lines that type themselves, for demos (the landing hero). The whole text is in the
 * HTML from the start: each character only fades in at its time, so nothing moves and long
 * commands wrap like the static terminal. Screen readers get each command as one piece of text.
 * Reduced motion: the finished text, no typing.
 */
export function TypeLines({
  lines,
  prompt,
  start = 0,
  charsPerSecond = 36,
  cursor = false,
  play = "mount",
  className,
}: TypeLinesProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (play !== "visible" || !element || prefersReducedMotion() || !isBelowFold(element)) return;
    // Below the window: back to the start while nobody sees it, then play when it scrolls in.
    const stopNear = whenNear(element, () => (element.dataset.run = "wait"));
    const stop = whenVisible(element, () => (element.dataset.run = "run"));
    return () => {
      stopNear();
      stop();
    };
  }, [play]);

  const { timed, end } = schedule(lines, start, charsPerSecond);
  const cursorAt = typeof cursor === "object" ? cursor.at : end;
  return (
    <span ref={ref} className={cn("ks-type-lines", className)}>
      {timed.map(({ line, at, typeAt, typeMs }, i) => {
        const later = i > 0 ? "ks-later" : undefined;
        // The reference's fades: output 250 ms, a prompt 100 ms.
        const fade = "output" in line ? 250 : 100;
        const style = { "--ks-at": ms(at), "--ks-fade": ms(fade) } as CSSProperties;
        if ("output" in line)
          return (
            <span key={i} className={later} style={style}>
              {line.output}
              {"\n"}
            </span>
          );
        const step = typeMs / Math.max(1, line.command.length);
        return (
          <span key={i} className={later} style={style}>
            {line.prompt ?? prompt} <span className="visually-hidden">{line.command}</span>
            <span aria-hidden="true">
              {[...line.command].map((char, c) => (
                <span key={c} className="ks-char" style={{ animationDelay: ms(typeAt + c * step) }}>
                  {char}
                </span>
              ))}
            </span>
            {"\n"}
          </span>
        );
      })}
      {cursor ? (
        <span
          className="ks-later"
          style={{ "--ks-at": ms(cursorAt), "--ks-fade": ms(100) } as CSSProperties}
        >
          {prompt}{" "}
          <span
            aria-hidden="true"
            className="bg-accent text-accent motion-blink"
            style={{ animationDelay: ms(cursorAt + 100) }}
          >
            _
          </span>
        </span>
      ) : null}
    </span>
  );
}

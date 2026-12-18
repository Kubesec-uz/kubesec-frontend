import type { CSSProperties } from "react";
import { cn } from "../lib/cn";

const COLORS = ["bg-accent", "bg-green-light", "bg-warning", "bg-brand", "bg-accent-pale"];
const PIECES = 28;

/**
 * A one-time burst of confetti over its positioned parent, from the middle or from
 * `--ks-burst-y` (a length from the top): pieces fly out and fade within 1.2 s, by `transform`
 * and `opacity` only. The places are computed from
 * the index, not at random, so every burst is the same and the server and client agree.
 * Decorative (`aria-hidden`); with reduced motion it is not drawn at all.
 */
export function Confetti({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("motion-confetti", className)}>
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * 2 * Math.PI + ((i * 37) % 11) / 20;
        const distance = 110 + ((i * 53) % 70);
        const style = {
          // Wider than high, and falling a little: the burst starts near a dialog's top edge.
          "--ks-x": `${Math.round(Math.cos(angle) * distance * 1.3)}px`,
          "--ks-y": `${Math.round(Math.sin(angle) * distance * 0.6 + 24)}px`,
          "--ks-r": `${((i * 97) % 360) - 180}deg`,
          "--ks-delay": `${(i % 4) * 40}ms`,
        } as CSSProperties;
        return (
          <span
            key={i}
            className={cn("ks-piece", COLORS[i % COLORS.length], i % 3 === 0 && "ks-piece-round")}
            style={style}
          />
        );
      })}
    </span>
  );
}

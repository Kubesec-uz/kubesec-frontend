"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "../lib/cn";

export type OtpInputProps = {
  /** Number of digits (the design uses 6). */
  length?: number;
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of each box, e.g. "Kod raqami"; the position is appended ("1/6"). */
  digitLabel: string;
  /** Name for a hidden input carrying the whole code, for plain form posts. */
  name?: string;
  className?: string;
  disabled?: boolean;
};

/**
 * One box per digit (54×62 outer: 52×60 content-box plus border, JetBrains Mono 22/600). Typing moves forward, Backspace moves
 * back, arrow keys move between boxes, and pasting a code fills all boxes.
 */
export function OtpInput({
  length = 6,
  value,
  onChange,
  digitLabel,
  name,
  className,
  disabled,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const setDigit = (i: number, digit: string) => {
    const next = digits.slice();
    next[i] = digit;
    onChange(next.join("").slice(0, length));
  };

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      e.preventDefault();
      setDigit(i - 1, "");
      focus(i - 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focus(pasted.length >= length ? length - 1 : pasted.length);
  };

  return (
    <div className={cn("flex flex-wrap gap-2.5", className)}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`${digitLabel} ${i + 1}/${length}`}
          onKeyDown={onKeyDown(i)}
          onPaste={onPaste}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            setDigit(i, d);
            if (d) focus(i + 1);
          }}
          className={cn(
            "border-line-strong bg-card text-22 text-fg h-[62px] w-[54px] rounded-md border text-center font-mono font-semibold",
            "focus-visible:border-accent focus-visible:outline-offset-0",
          )}
        />
      ))}
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}

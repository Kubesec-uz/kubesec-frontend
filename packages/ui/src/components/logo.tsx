import { useId, type ComponentProps } from "react";
import { cn } from "../lib/cn";

/** Logo sizes used across the design (width × height of the mark). */
const MARK_SIZE = {
  xs: [23, 26], // exam top bar
  sm: [25, 28], // footer, admin sidebar, certificate cards
  md: [27, 30], // app header
  lg: [28, 32], // public header
  xl: [30, 34], // lab top bar
  "2xl": [32, 36], // auth brand panel
} as const;

export type LogoSize = keyof typeof MARK_SIZE;

/** Wordmark font size that goes with each mark size in the design. */
const WORDMARK_SIZE: Record<LogoSize, string> = {
  xs: "text-18",
  sm: "text-18",
  md: "text-19",
  lg: "text-20",
  xl: "text-20",
  "2xl": "text-20",
};

/**
 * The KubeSec shield mark (design/site/assets/kubesec-logo.svg), inlined so it needs no
 * extra request. Gradient ids get a per-instance suffix: several logos can share a page.
 */
export function LogoMark({
  size = "lg",
  className,
  title,
  ...props
}: { size?: LogoSize; title?: string } & Omit<ComponentProps<"svg">, "children">) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  const [w, h] = MARK_SIZE[size];
  return (
    <svg
      viewBox="18 14 64 72"
      width={w}
      height={h}
      className={cn("block shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={id("ksHex")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1E9BF5" />
          <stop offset="1" stopColor="#0838D4" />
        </linearGradient>
        <linearGradient id={id("ksRim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#A9D6D0" />
        </linearGradient>
        <linearGradient id={id("ksL")} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#05E57A" />
          <stop offset="1" stopColor="#00B56E" />
        </linearGradient>
        <linearGradient id={id("ksR")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#00AE68" />
          <stop offset="1" stopColor="#00867A" />
        </linearGradient>
        <filter id={id("ksShadow")} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx="1.6"
            dy="2.2"
            stdDeviation="1.8"
            floodColor="#021A6B"
            floodOpacity="0.45"
          />
        </filter>
      </defs>
      <path
        d="M50 19l27 15.5v31L50 81 23 65.5v-31z"
        fill={`url(#${id("ksHex")})`}
        stroke={`url(#${id("ksHex")})`}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M50 27.5c6 4 12 7 19 8V48c0 11-8 19.5-19 24-11-4.5-19-13-19-24V35.5c7-1 13-4 19-8z"
        fill={`url(#${id("ksRim")})`}
        filter={`url(#${id("ksShadow")})`}
      />
      <path
        d="M50 31.2c5.4 3.4 10.8 6 16.2 6.9v10.1c0 9.4-6.6 16.8-16.2 20.8-9.6-4-16.2-11.4-16.2-20.8V38.1c5.4-.9 10.8-3.5 16.2-6.9z"
        fill="#0B8A55"
      />
      <path
        d="M50 32.6c-5 3.2-10 5.6-15 6.5v9.1c0 8.7 6.1 15.6 15 19.4z"
        fill={`url(#${id("ksL")})`}
      />
      <path
        d="M50 32.6c5 3.2 10 5.6 15 6.5v9.1c0 8.7-6.1 15.6-15 19.4z"
        fill={`url(#${id("ksR")})`}
      />
    </svg>
  );
}

/** The surface a logo sits on: every screen of the product is dark; `light` is for white paper. */
export type LogoSurface = "dark" | "light";

/** The v2.4 Logo board's two wordmarks: "KubeSec" and ".uz" on a dark and on a light surface. */
const WORDMARK_TONE: Record<LogoSurface, { name: string; uz: string }> = {
  dark: { name: "text-fg", uz: "text-green" },
  light: { name: "text-base", uz: "text-green-on-light" },
};

/**
 * "KubeSec.uz" — Space Grotesk 700, ".uz" in the brand green as the v2.4 Logo board draws it:
 * #10D47A on a dark surface, #078A57 on a light one (D-17.1).
 */
export function Wordmark({
  size = "lg",
  surface = "dark",
  className,
}: {
  size?: LogoSize;
  surface?: LogoSurface;
  className?: string;
}) {
  const tone = WORDMARK_TONE[surface];
  return (
    <span className={cn("font-heading font-bold", tone.name, WORDMARK_SIZE[size], className)}>
      KubeSec<span className={tone.uz}>.uz</span>
    </span>
  );
}

/** Mark + wordmark, as used in every header and footer. The wrapper (link or not) is up to the caller. */
export function Logo({
  size = "lg",
  surface = "dark",
  className,
  children,
}: {
  size?: LogoSize;
  surface?: LogoSurface;
  className?: string;
  /** Extra content after the wordmark, e.g. the admin "Admin" pill. */
  children?: React.ReactNode;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <Wordmark size={size} surface={surface} />
      {/* A space for the text alternative ("KubeSec.uz Admin"); flex layout ignores it. */}
      {children ? " " : null}
      {children}
    </span>
  );
}

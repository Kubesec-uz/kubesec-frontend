import localFont from "next/font/local";

/*
 * Self-hosted fonts (OFL) from packages/tokens/fonts — the design's bundled files plus
 * Inter 700, JetBrains Mono 600/700 and the Cyrillic subsets (agreed). Each subset is its own
 * family with a unicode-range, so Cyrillic files download only when Cyrillic text is shown.
 * Space Grotesk has no Cyrillic: Russian headings fall back to the system sans.
 *
 * Usage (root layout): <html className={fontVariables}>.
 */

// next/font reads its options at build time: values must be literals, not constants.
//
// adjustFontFallback is off: next/font would otherwise put a metric-adjusted Arial in front of
// the stack, and glyphs these fonts lack (→ ✓ ▾ ●) would come from Arial. The design draws
// them with the next family in its stack (system-ui / monospace).

const interLatin = localFont({
  variable: "--ks-inter-latin",
  display: "swap",
  adjustFontFallback: false,
  src: [
    { path: "../../tokens/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../tokens/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../tokens/fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../tokens/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
});

const interCyrillic = localFont({
  variable: "--ks-inter-cyrillic",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
  declarations: [
    { prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  ],
  src: [
    { path: "../../tokens/fonts/inter-cyrillic-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../tokens/fonts/inter-cyrillic-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../tokens/fonts/inter-cyrillic-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../tokens/fonts/inter-cyrillic-700-normal.woff2", weight: "700", style: "normal" },
  ],
});

const spaceGrotesk = localFont({
  variable: "--ks-space-grotesk",
  display: "swap",
  adjustFontFallback: false,
  src: [
    {
      path: "../../tokens/fonts/space-grotesk-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/space-grotesk-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/space-grotesk-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
});

const monoLatin = localFont({
  variable: "--ks-mono-latin",
  display: "swap",
  adjustFontFallback: false,
  src: [
    {
      path: "../../tokens/fonts/jetbrains-mono-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
});

const monoCyrillic = localFont({
  variable: "--ks-mono-cyrillic",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
  declarations: [
    { prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  ],
  src: [
    {
      path: "../../tokens/fonts/jetbrains-mono-cyrillic-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-cyrillic-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-cyrillic-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../tokens/fonts/jetbrains-mono-cyrillic-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
});

/** Class names that define the --ks-* variables; put them on <html>. */
export const fontVariables = [interLatin, interCyrillic, spaceGrotesk, monoLatin, monoCyrillic]
  .map((f) => f.variable)
  .join(" ");

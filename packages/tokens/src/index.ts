import designTokens from "./design-tokens.json";
import extensions from "./extensions.json";
import motionTokens from "./motion.json";

/** design/tokens.json, verbatim. */
export const designTokensOriginal = designTokens;

/** Values the design uses but tokens.json does not name. Only adds keys. */
export const tokenExtensions = extensions;

export const color = {
  bg: { ...designTokens.color.bg, ...extensions.color.bg },
  border: { ...designTokens.color.border, ...extensions.color.border },
  text: { ...designTokens.color.text, ...extensions.color.text },
  brand: designTokens.color.brand,
  status: { ...designTokens.color.status, ...extensions.color.status },
  overlay: extensions.color.overlay,
  /** Activity heatmap, level 0 (none) … 4 (most). */
  heat: extensions.color.heat,
} as const;

export const gradient = { ...designTokens.gradient, ...extensions.gradient } as const;
export const font = designTokens.font;
export const radius = { ...designTokens.radius, ...extensions.radius } as const;
export const shadow = { ...extensions.shadow, ...motionTokens.shadow } as const;
export const layout = { ...designTokens.layout, ...extensions.layout } as const;

const ms = (value: string) => Number.parseInt(value, 10);

/** Durations, curves and stagger step (motion.json). `ms` has the durations as numbers for scripts. */
export const motion = {
  duration: motionTokens.duration,
  easing: motionTokens.easing,
  stagger: motionTokens.stagger,
  ms: {
    fast: ms(motionTokens.duration.fast),
    base: ms(motionTokens.duration.base),
    slow: ms(motionTokens.duration.slow),
    entrance: ms(motionTokens.duration.entrance),
    stagger: ms(motionTokens.stagger),
  },
} as const;

export const tokens = { color, gradient, font, radius, shadow, layout, motion } as const;
export type Tokens = typeof tokens;

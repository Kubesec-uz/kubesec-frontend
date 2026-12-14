import designTokens from "./design-tokens.json";
import extensions from "./extensions.json";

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
} as const;

export const gradient = { ...designTokens.gradient, ...extensions.gradient } as const;
export const font = designTokens.font;
export const radius = { ...designTokens.radius, ...extensions.radius } as const;
export const shadow = extensions.shadow;
export const layout = { ...designTokens.layout, ...extensions.layout } as const;

export const tokens = { color, gradient, font, radius, shadow, layout } as const;
export type Tokens = typeof tokens;

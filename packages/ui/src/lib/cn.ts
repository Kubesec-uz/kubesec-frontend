import { tokenExtensions } from "@kubesec/tokens";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge, validators } from "tailwind-merge";

/**
 * tailwind-merge must know the custom theme scales, otherwise `text-15` (font size)
 * and `text-fg` (colour) look like the same utility and one of them gets dropped.
 * The scales are overridden, not extended: the theme drops Tailwind's defaults, and
 * `text-base` here is the page colour (bg.base), not Tailwind's "base" font size.
 */
const fontSizes = Object.keys(tokenExtensions.fontSize);

const twMerge = extendTailwindMerge({
  override: {
    // tailwind-merge hard-codes "base" in the font-size group; replace the whole group.
    classGroups: {
      "font-size": [
        {
          text: [...fontSizes, validators.isArbitraryVariableLength, validators.isArbitraryLength],
        },
      ],
    },
    theme: {
      text: fontSizes,
      tracking: Object.keys(tokenExtensions.tracking),
      radius: [
        "pill",
        "card",
        "card-large",
        "input",
        "badge",
        "xs",
        "sm",
        "md",
        "lg",
        "xl",
        "xxl",
        "xxxl",
      ],
      shadow: ["nav-active", "hero-glow", "resting", "raised", "floating", "live-dot", "card-edge"],
      ease: ["standard", "enter", "exit"],
      font: ["heading", "body", "mono"],
      container: ["page", "narrow", "sidebar"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

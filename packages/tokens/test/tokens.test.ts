import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTheme } from "../scripts/build-theme.mjs";
import { color, designTokensOriginal, motion, shadow, tokenExtensions } from "../src";

const root = join(__dirname, "..");

function leafPaths(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => leafPaths(v, prefix ? `${prefix}.${k}` : k));
}

describe("tokens", () => {
  // The design package lives next to the repo locally; CI does not have it.
  const designFile = join(root, "../../../kubesec-ui-design/design/tokens.json");
  it.skipIf(!existsSync(designFile))("keeps design/tokens.json verbatim", () => {
    expect(JSON.parse(readFileSync(designFile, "utf8"))).toEqual(designTokensOriginal);
  });

  it("extensions only add keys and never redefine a design token", () => {
    const original = new Set(leafPaths(designTokensOriginal));
    const clashes = leafPaths(tokenExtensions).filter((p) => original.has(p));
    expect(clashes).toEqual([]);
  });

  it("merged colours still carry the original values", () => {
    expect(color.bg.base).toBe("#07090F");
    expect(color.border.stronger).toBe("#3A4458");
    expect(color.brand.primary).toBe("#2563EB");
  });

  it("motion has the agreed durations, and an entrance never takes longer than 1.2 s", () => {
    expect(motion.ms).toMatchObject({ fast: 120, base: 200, slow: 320 });
    expect(motion.ms.entrance).toBeLessThanOrEqual(1200);
    expect(Object.keys(shadow)).toEqual(expect.arrayContaining(["resting", "raised", "floating"]));
  });

  it("generated/theme.css is up to date", () => {
    const committed = readFileSync(join(root, "generated/theme.css"), "utf8");
    expect(committed).toBe(buildTheme());
  });
});

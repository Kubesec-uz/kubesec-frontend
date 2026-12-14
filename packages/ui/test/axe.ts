import axe from "axe-core";
import { expect } from "vitest";

/**
 * Runs axe on a rendered container and fails with a readable list of violations.
 * Colour contrast is skipped: jsdom does not compute styles (checked in Playwright instead).
 */
export async function expectNoAxeViolations(container: Element) {
  const result = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  const summary = result.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary).toEqual([]);
}

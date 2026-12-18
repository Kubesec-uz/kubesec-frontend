"use client";

import { useEffect, useState } from "react";

/** The states a review shows without a pointer or keyboard, and their classes. */
export const FORCED = {
  hover: "force-hover",
  "focus-visible": "force-focus-visible",
  pressed: "force-active",
} as const;

/** Everything inside an element with this class shows its reduced-motion variant (CSS only). */
export const REDUCED = "force-reduced";

/** A pseudo-class that is not part of an escaped class name (`.hover\:bg-card:hover`). */
const PSEUDO = /(?<!\\):(hover|active|focus-visible|focus-within)(?![\w-])/g;
const REDUCE = /prefers-reduced-motion:\s*reduce/;

type Parent = CSSStyleSheet | CSSGroupingRule;
type Copy = { parent: Parent; after: CSSRule; text: string };

/**
 * For this review page only: copies the page's CSS rules so that states can be shown side by
 * side with the real styles (the way Storybook's pseudo-states add-on does it).
 *
 * - A rule for `:hover`, `:active`, `:focus-visible` or `:focus-within` gets a twin for
 *   `.force-hover`, `.force-active`… on the same element.
 * - A rule inside `@media (prefers-reduced-motion: reduce)` gets a twin that applies inside
 *   `.force-reduced`, next to the media rule (same layer, so the cascade stays the same).
 *
 * The twins are removed when the page goes. Returns how many were added.
 */
export function useForcedStates() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const copies: Copy[] = [];
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // another origin's sheet
      }
      if (rules) collect(sheet, copies);
    }
    const added: { parent: Parent; rule: CSSRule }[] = [];
    for (const { parent, after, text } of copies) {
      const index = Array.prototype.indexOf.call(parent.cssRules, after);
      if (index < 0) continue;
      try {
        parent.insertRule(text, index + 1);
        added.push({ parent, rule: parent.cssRules[index + 1]! });
      } catch {
        // A selector this browser cannot parse once rewritten: that state is not shown.
      }
    }
    const frame = requestAnimationFrame(() => setCount(added.length));
    return () => {
      cancelAnimationFrame(frame);
      for (const { parent, rule } of added) {
        const index = Array.prototype.indexOf.call(parent.cssRules, rule);
        if (index >= 0) parent.deleteRule(index);
      }
    };
  }, []);
  return count;
}

function collect(parent: Parent, copies: Copy[]) {
  for (const rule of parent.cssRules) {
    if (rule instanceof CSSStyleRule) {
      const forced = forcedSelector(rule.selectorText);
      if (forced) copies.push({ parent, after: rule, text: `${forced}{${rule.style.cssText}}` });
    } else if (rule instanceof CSSGroupingRule) {
      if (rule instanceof CSSMediaRule && REDUCE.test(rule.conditionText)) {
        for (const inner of rule.cssRules) {
          if (!(inner instanceof CSSStyleRule)) continue;
          // With the forced states too: "pressed" inside .force-reduced does not scale.
          const scoped = selectors(inner.selectorText)
            .flatMap((selector) => [selector, ...forceOne(selector)])
            .map((selector) =>
              /^(:root|html)$/.test(selector) ? `.${REDUCED}` : `.${REDUCED} ${selector}`,
            )
            .join(", ");
          copies.push({ parent, after: rule, text: `${scoped}{${inner.style.cssText}}` });
        }
      }
      collect(rule, copies);
    }
  }
}

/** The selectors of a list that use one of the states, with the state as a class. */
function forcedSelector(list: string): string | null {
  const forced = selectors(list).flatMap(forceOne);
  return forced.length ? forced.join(", ") : null;
}

/** The selector with its states as classes, or nothing when it has none. */
function forceOne(selector: string): string[] {
  if (!selector.match(PSEUDO)) return [];
  return [
    selector.replace(PSEUDO, (_, state: string) =>
      state === "active" ? `.${FORCED.pressed}` : `.force-${state}`,
    ),
  ];
}

/** Splits a selector list at its top-level commas (not those inside `:is(…)`). */
function selectors(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const char = list[i];
    if (char === "\\") i++;
    else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === "," && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(list.slice(start).trim());
  return out.filter(Boolean);
}

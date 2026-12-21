type Messages = { [key: string]: string | string[] | Messages };

/**
 * Deep-merges `override` onto `base`; empty strings in `override` are ignored. A list (read with
 * `t.raw`, e.g. a plan's features) is taken whole: merging it as an object would turn it into
 * `{ 0: …, 1: … }`, which has no `map`. The catalogue check keeps lists the same length (D-19.2).
 */
export function mergeMessages(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const current = out[key];
    if (typeof value === "string") {
      if (value !== "") out[key] = value;
    } else if (Array.isArray(value)) {
      if (value.length > 0) out[key] = value;
    } else if (typeof current === "object" && !Array.isArray(current)) {
      out[key] = mergeMessages(current, value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

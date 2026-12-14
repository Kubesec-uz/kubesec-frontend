type Messages = { [key: string]: string | Messages };

/** Deep-merges `override` onto `base`; empty strings in `override` are ignored. */
export function mergeMessages(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const current = out[key];
    if (typeof value === "string") {
      if (value !== "") out[key] = value;
    } else if (typeof current === "object") {
      out[key] = mergeMessages(current, value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

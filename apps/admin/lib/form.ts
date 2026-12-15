/** Reads the fields of a submitted form. */
export function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** A number field; `null` when it is empty or not a number. */
export function number(form: FormData, name: string): number | null {
  const value = text(form, name);
  const parsed = Number(value);
  return value === "" || Number.isNaN(parsed) ? null : parsed;
}

/** The items of "one, two" or of one item per line. */
export function list(value: string, separator: "," | "\n"): string[] {
  return value
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);
}

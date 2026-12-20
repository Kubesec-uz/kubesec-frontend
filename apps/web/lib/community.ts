/** Limits of a new forum thread (core-api D-43); the form checks them before the API does. */
export const THREAD_LIMITS = { title: [5, 200], tag: [2, 30], body: [1, 10_000] } as const;

/** A tag as core-api stores it: `#` dropped, lower case, 2–30 of a-z, 0-9 and "-". */
export function normalizeTag(input: string): string | null {
  const tag = input.trim().replace(/^#/, "").toLowerCase();
  return /^[a-z0-9-]{2,30}$/.test(tag) ? tag : null;
}

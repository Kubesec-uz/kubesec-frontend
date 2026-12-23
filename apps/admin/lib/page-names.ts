/** The pages that have a name in the catalogue (`pages.names`); another page is shown by its slug. */
const NAMED = ["about"] as const;
export type NamedPage = (typeof NAMED)[number];

export const isNamedPage = (slug: string): slug is NamedPage =>
  (NAMED as readonly string[]).includes(slug);

/** A page slug as the API takes it (backend: `^[a-z][a-z0-9-]{1,40}$`). */
export const isPageSlug = (slug: string) => /^[a-z][a-z0-9-]{1,40}$/.test(slug);

/** Where the public site shows a page, without the language; `null` for a page it has no route for. */
export const publicPath = (slug: string): string | null => (slug === "about" ? "/about" : null);

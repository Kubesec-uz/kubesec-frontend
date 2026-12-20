import { notFound } from "next/navigation";

/**
 * Route parameters are checked before any API call. core-api answers 400 to a path id it cannot
 * parse ("/live/studio" once reached /live/[id] that way and crashed in generateMetadata), so a
 * value that cannot name anything is the not-found page, in the page and in its metadata alike.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** kubesec-backend `catalog::domain::is_slug`: lowercase ASCII words joined by single hyphens. */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MAX = 120;
/** Class invite codes (8 characters) and certificate codes (`KS-XXXX-XXXX-XXXX`), as typed. */
const CODE = /^[A-Za-z0-9-]{1,64}$/;

export const isUuid = (value: string) => UUID.test(value);
export const isSlug = (value: string) => value.length <= SLUG_MAX && SLUG.test(value);
export const isCode = (value: string) => CODE.test(value);

/** The id, or the not-found page. */
export function uuidParam(value: string): string {
  if (!isUuid(value)) notFound();
  return value;
}

/** The slug, or the not-found page. */
export function slugParam(value: string): string {
  if (!isSlug(value)) notFound();
  return value;
}

/** `decodeURIComponent` without its URIError on a broken escape ("%E0%A4%A"): null instead. */
function decoded(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/** The code, or the not-found page. Spaces typed into a pasted link are dropped first. */
export function codeParam(value: string): string {
  const code = decoded(value)?.replace(/\s+/g, "") ?? "";
  if (!isCode(code)) notFound();
  return code;
}

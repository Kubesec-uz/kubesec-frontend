const PREFIXES = ["https://", "http://", "mailto:", "#"];

function hasControlOrBackslash(href: string): boolean {
  for (const char of href) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f) || char === "\\") return true;
  }
  return false;
}

/**
 * The API's rule for a link in user content (`is_safe_href`): http, https, mailto, an anchor or
 * a site path. Anything else, such as `javascript:` or `//host`, is not rendered as a link.
 */
export function isSafeHref(href: string): boolean {
  const sitePath = href.startsWith("/") && !href.startsWith("//");
  const known = PREFIXES.some((prefix) => href.startsWith(prefix));
  return (sitePath || known) && !hasControlOrBackslash(href);
}

/** A path of this site ("/courses"), which the app's own link renders. */
export const isSitePath = (href: string) => href.startsWith("/") && isSafeHref(href);

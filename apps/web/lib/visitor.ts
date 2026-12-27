import { isIP } from "node:net";

/**
 * The headers with which this app vouches to core-api for the visitor's address, so that what
 * signed-out visitors send is limited per visitor (backend D-292, D-296). core-api itself sees
 * only this app.
 *
 * The address is the last entry of `X-Forwarded-For`: the one our own proxy wrote. The entries
 * before it are whatever the visitor sent. `KUBESEC_WEB_SECRET` proves to core-api that the header
 * comes from here; without it, or without an address, nothing is said, and the request counts for
 * the limit that such requests share.
 */
export function visitorHeaders(
  from: Pick<Headers, "get">,
  secret = process.env.KUBESEC_WEB_SECRET,
): Record<string, string> {
  const address = from.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  if (!secret || isIP(address) === 0) return {};
  return { "x-kubesec-visitor": address, "x-kubesec-web-secret": secret };
}

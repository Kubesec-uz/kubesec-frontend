import { NextResponse } from "next/server";
import { sessionProxy } from "@/auth";
import { isDecodable, isProtected, loginHref } from "@/lib/routes";

/**
 * Runs before every page: keeps the Keycloak tokens fresh, and sends signed-out visitors of the
 * cabinet to /login with the way back. A path that cannot be decoded is the not-found page.
 */
export const proxy = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  if (!isDecodable(pathname)) return NextResponse.rewrite(new URL("/_not-found", request.nextUrl));
  if (signedIn || !isProtected(pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL(loginHref(pathname + search), request.nextUrl));
});

export const config = { matcher: ["/((?!api/|_next/|dev-hls/|.*\\.(?:ico|png|svg|woff2)$).*)"] };

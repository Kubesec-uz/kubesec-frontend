import { NextResponse } from "next/server";
import { sessionProxy } from "@/auth";
import { isDecodable, routes, signInHref } from "@/lib/navigation";

/**
 * Runs before every page: keeps the Keycloak tokens fresh, and sends signed-out visitors to
 * /signin with the way back. A path that cannot be decoded is the not-found page.
 */
export const proxy = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  // Any unknown path reaches the panel's catch-all, which shows the panel's not-found page.
  if (!isDecodable(pathname)) return NextResponse.rewrite(new URL("/not-found", request.nextUrl));
  if (signedIn || pathname === routes.signIn) return NextResponse.next();
  return NextResponse.redirect(new URL(signInHref(pathname + search), request.nextUrl));
});

export const config = { matcher: ["/((?!api/|_next/|.*\\.(?:ico|png|svg|woff2)$).*)"] };

import { NextResponse } from "next/server";
import { sessionProxy } from "@/auth";
import { routes, signInHref } from "@/lib/navigation";

/**
 * Runs before every page: keeps the Keycloak tokens fresh, and sends signed-out visitors to
 * /signin with the way back.
 */
export const proxy = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  if (signedIn || pathname === routes.signIn) return NextResponse.next();
  return NextResponse.redirect(new URL(signInHref(pathname + search), request.nextUrl));
});

export const config = { matcher: ["/((?!api/|_next/|.*\\.(?:ico|png|svg|woff2)$).*)"] };

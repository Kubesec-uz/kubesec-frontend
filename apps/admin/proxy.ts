import { allowPage, ANSWER_CSP, secured, type PageNeeds } from "@kubesec/auth/security-headers";
import { NextResponse, type NextRequest } from "next/server";
import { sessionProxy } from "@/auth";
import { isDecodable, isFile, isHandler, routes, signInHref } from "@/lib/navigation";

/** The panel loads nothing from outside this app (D-19.90). */
const NEEDS: PageNeeds = {};

/**
 * Keeps the Keycloak tokens fresh, and sends signed-out visitors to /signin with the way back. A
 * path that cannot be decoded is the not-found page.
 */
const pages = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  // Next.js takes the nonce for its scripts from the request.
  const csp = isHandler(pathname) ? ANSWER_CSP : allowPage(request, NEEDS);
  // Any unknown path reaches the panel's catch-all, which shows the panel's not-found page.
  if (!isDecodable(pathname)) {
    return secured(NextResponse.rewrite(new URL("/not-found", request.nextUrl), { request }), csp);
  }
  if (signedIn || pathname === routes.signIn) {
    return secured(NextResponse.next({ request }), csp);
  }
  const signIn = new URL(signInHref(pathname + search), request.nextUrl);
  return secured(NextResponse.redirect(signIn), csp);
});

/**
 * Runs before everything but Next.js's own files: the security headers of every answer (D-19.89),
 * and for pages the session (above). Handlers under /api/ check the session themselves.
 */
export function proxy(request: NextRequest, context: never) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/") && isHandler(pathname)) {
    return secured(NextResponse.next(), ANSWER_CSP);
  }
  // An address under /api/ or a file name that no route has: the not-found page.
  if (pathname.startsWith("/api/") || isFile(pathname)) {
    const csp = allowPage(request, NEEDS);
    return secured(NextResponse.next({ request }), csp);
  }
  return pages(request, context);
}

/**
 * Not the upload of a CTF file: Next.js keeps a copy of the body for the proxy and cuts it at
 * 10 MB, and the files have up to 20 MiB. next.config.ts sets that route's headers.
 */
export const config = {
  matcher: ["/((?!_next/|api/ctf/challenges/[^/]+/attachments$).*)"],
};

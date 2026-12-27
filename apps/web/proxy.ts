import createMiddleware from "next-intl/middleware";
import { allowPage, ANSWER_CSP, secured, type PageNeeds } from "@kubesec/auth/security-headers";
import { NextResponse, type NextRequest } from "next/server";
import { sessionProxy } from "@/auth";
import { defaultLocale, isLocale, PROFILE_LOCALE_COOKIE } from "@/i18n/config";
import { PATHNAME_HEADER, routing } from "@/i18n/routing";
import {
  isDecodable,
  isFile,
  isHandler,
  isProtected,
  isUnlocalized,
  localizedHref,
  loginHref,
  splitLocale,
} from "@/lib/routes";

/** next-intl: `/` and unprefixed paths go to a language; prefixed pages get theirs. */
const localize = createMiddleware(routing);

/** What the pages load from outside this app (D-19.90). */
const NEEDS: PageNeeds = {
  youtube: true,
  hls: true,
  // The live chat (core-api) and the lab terminal (terminal-gateway).
  sockets: ["KUBESEC_PUBLIC_API_URL", "KUBESEC_TERMINAL_PUBLIC_URL"],
};

/**
 * Keeps the Keycloak tokens fresh, puts every page under its language (next-intl's middleware),
 * and sends signed-out visitors of the cabinet to the sign-in page in their language with the way
 * back. A path that cannot be decoded is the not-found page.
 */
const pages = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  // Next.js takes the nonce for its scripts from the request; next-intl passes the headers on.
  const csp = allowPage(request, NEEDS);
  const { locale, path } = splitLocale(pathname);
  if (!isDecodable(pathname)) {
    const notFound = new URL(`/${locale ?? defaultLocale}/_not-found`, request.nextUrl);
    return secured(NextResponse.rewrite(notFound, { request }), csp);
  }
  if (locale === null && signedIn) {
    // "/" and unprefixed paths: the signed-in user's profile first (D-19.12); next-intl then
    // goes by the cookie, Accept-Language and uz.
    const profile = request.cookies.get(PROFILE_LOCALE_COOKIE)?.value;
    if (isLocale(profile)) {
      const target = new URL(localizedHref(profile, pathname + search), request.nextUrl);
      return secured(NextResponse.redirect(target), csp);
    }
  }
  // The page's path without the language, for its hreflang alternates (i18n/metadata.ts).
  request.headers.set(PATHNAME_HEADER, path);
  const response = localize(request);
  if (response.headers.has("location") || locale === null || signedIn || !isProtected(path)) {
    return secured(response, csp);
  }
  const login = new URL(localizedHref(locale, loginHref(pathname + search)), request.nextUrl);
  return secured(NextResponse.redirect(login), csp);
});

/** Route handlers and files that keep the session as it is: they read the cookie themselves. */
const handlers = sessionProxy(() => secured(NextResponse.next(), ANSWER_CSP));

/**
 * Runs before everything but Next.js's own files: the security headers of every answer (D-19.89),
 * and for pages the session and the language (above).
 */
export function proxy(request: NextRequest, context: never) {
  const { pathname } = request.nextUrl;
  // An address under /api/ or a file name that no route has: the 404 page outside the languages.
  if (isFile(pathname) || (pathname.startsWith("/api/") && !isHandler(pathname))) {
    const csp = allowPage(request, NEEDS);
    return secured(NextResponse.next({ request }), csp);
  }
  if (pathname.startsWith("/api/")) return secured(NextResponse.next(), ANSWER_CSP);
  return isUnlocalized(pathname) ? handlers(request, context) : pages(request, context);
}

export const config = { matcher: ["/((?!_next/|dev-hls/).*)"] };

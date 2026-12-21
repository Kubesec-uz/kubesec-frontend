import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { sessionProxy } from "@/auth";
import { defaultLocale, isLocale, PROFILE_LOCALE_COOKIE } from "@/i18n/config";
import { PATHNAME_HEADER, routing } from "@/i18n/routing";
import {
  isDecodable,
  isProtected,
  isUnlocalized,
  localizedHref,
  loginHref,
  splitLocale,
} from "@/lib/routes";

/** next-intl: `/` and unprefixed paths go to a language; prefixed pages get theirs. */
const localize = createMiddleware(routing);

/**
 * Runs before every page: keeps the Keycloak tokens fresh, puts every page under its language
 * (next-intl's middleware), and sends signed-out visitors of the cabinet to the sign-in page in
 * their language with the way back. A path that cannot be decoded is the not-found page.
 */
export const proxy = sessionProxy((request, signedIn) => {
  const { pathname, search } = request.nextUrl;
  if (isUnlocalized(pathname)) return NextResponse.next();
  const { locale, path } = splitLocale(pathname);
  if (!isDecodable(pathname)) {
    return NextResponse.rewrite(new URL(`/${locale ?? defaultLocale}/_not-found`, request.nextUrl));
  }
  if (locale === null && signedIn) {
    // "/" and unprefixed paths: the signed-in user's profile first (D-19.12); next-intl then
    // goes by the cookie, Accept-Language and uz.
    const profile = request.cookies.get(PROFILE_LOCALE_COOKIE)?.value;
    if (isLocale(profile)) {
      return NextResponse.redirect(
        new URL(localizedHref(profile, pathname + search), request.nextUrl),
      );
    }
  }
  // The page's path without the language, for its hreflang alternates (i18n/metadata.ts).
  // next-intl passes the request's headers on to the page.
  request.headers.set(PATHNAME_HEADER, path);
  const response = localize(request);
  if (response.headers.has("location") || locale === null) return response;
  if (signedIn || !isProtected(path)) return response;
  return NextResponse.redirect(
    new URL(localizedHref(locale, loginHref(pathname + search)), request.nextUrl),
  );
});

export const config = { matcher: ["/((?!api/|_next/|dev-hls/|.*\\.(?:ico|png|svg|woff2)$).*)"] };

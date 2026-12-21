import "server-only";
import { cookies, headers } from "next/headers";
import {
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  negotiateLocale,
  PROFILE_LOCALE_COOKIE,
  type Locale,
} from "./config";

/** Remembers the profile's language for the proxy (a Server Action or Route Handler only). */
export async function rememberProfileLocale(locale: Locale) {
  (await cookies()).set(PROFILE_LOCALE_COOKIE, locale, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
  });
}

/**
 * The language of the page a request outside the pages came from (the sign-in callback): the
 * NEXT_LOCALE cookie, which next-intl keeps at the last page's language unless Accept-Language
 * already gives it, else Accept-Language.
 */
export async function visitorLocale(): Promise<Locale> {
  const cookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;
  return negotiateLocale((await headers()).get("accept-language"));
}

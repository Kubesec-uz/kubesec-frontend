import "server-only";
import { cookies, headers } from "next/headers";
import {
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_OFFER_COOKIE,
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
 * At sign-in (D-19.50): `picked`, the token's `locale` (a language chosen on Keycloak's sign-in
 * page), becomes an offer when it is one of ours and not the profile's; otherwise any earlier
 * offer goes. Nothing changes the profile here: the user answers the offer.
 */
export async function rememberLocaleOffer(profile: Locale, picked: string | undefined) {
  const store = await cookies();
  const language = picked?.split(/[-_]/)[0]?.toLowerCase();
  if (isLocale(language) && language !== profile) {
    store.set(LOCALE_OFFER_COOKIE, language, { httpOnly: true, sameSite: "lax", path: "/" });
  } else {
    store.delete(LOCALE_OFFER_COOKIE);
  }
}

/** The profile's language as the sign-in or the switcher left it, if known. */
export async function profileLocale(): Promise<Locale | null> {
  const value = (await cookies()).get(PROFILE_LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : null;
}

/** The language on offer (D-19.50), if any. */
export async function localeOffer(): Promise<Locale | null> {
  const offer = (await cookies()).get(LOCALE_OFFER_COOKIE)?.value;
  return isLocale(offer) ? offer : null;
}

/** Ends the offer (a Server Action or Route Handler only). */
export async function dropLocaleOffer() {
  (await cookies()).delete(LOCALE_OFFER_COOKIE);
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

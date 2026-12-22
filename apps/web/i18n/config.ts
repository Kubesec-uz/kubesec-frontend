/** The languages and the cookie come from @kubesec/i18n, shared with admin and the browser tests. */
export {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeNames,
  locales,
  negotiateLocale,
  TIME_ZONE,
  type Locale,
} from "@kubesec/i18n";

/**
 * The signed-in user's profile language, kept for proxy.ts: set at sign-in from
 * GET /api/v1/me/settings and when the switcher saves a choice (D-19.12). Only read while a
 * session exists. NEXT_LOCALE is next-intl's: the language of the last page shown.
 */
export const PROFILE_LOCALE_COOKIE = "kubesec-profile-locale";

/**
 * A language picked on the sign-in page that is not the profile's (D-19.50): set at sign-in, for
 * the browser session; the offer to switch shows while it is there. Answering removes it.
 */
export const LOCALE_OFFER_COOKIE = "kubesec-locale-offer";

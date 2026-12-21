import { isLocale, negotiateLocale, type Locale } from "@kubesec/i18n";

export {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeNames,
  locales,
  type Locale,
} from "@kubesec/i18n";

/**
 * The admin's language (D-19.1, D-19.20). No prefix in the address: the signed-in user's profile
 * decides, then the `NEXT_LOCALE` cookie, then the browser's Accept-Language, then `uz`.
 */
export function chooseLocale({
  profile,
  cookie,
  acceptLanguage,
}: {
  profile?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
}): Locale {
  if (isLocale(profile)) return profile;
  if (isLocale(cookie)) return cookie;
  return negotiateLocale(acceptLanguage);
}

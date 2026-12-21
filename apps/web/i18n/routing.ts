import { defineRouting } from "next-intl/routing";
import { defaultLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, locales } from "./config";

/**
 * Every page lives under /uz, /ru or /en (frontend D-19.1, D-19.10). The cookie keeps the last
 * language for a year; `/` and unprefixed paths use it after the signed-in user's profile
 * (proxy.ts). hreflang comes from the pages' metadata, not from a Link header (D-19.13).
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
  localeCookie: { name: LOCALE_COOKIE, maxAge: LOCALE_COOKIE_MAX_AGE },
  alternateLinks: false,
});

/** The request header in which proxy.ts passes a page's path without the prefix to metadata. */
export const PATHNAME_HEADER = "x-kubesec-pathname";

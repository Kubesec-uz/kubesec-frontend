import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "./config";
import { mergeMessages } from "./merge";

// No locale prefix in URLs: routes stay as designed (/courses, /learn …).
// The locale comes from a cookie; ru/en are prepared but empty, so missing keys fall back to uz.
export default getRequestConfig(async () => {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(fromCookie) ? fromCookie : defaultLocale;
  const fallback = (await import(`../messages/${defaultLocale}.json`)).default;
  const messages =
    locale === defaultLocale
      ? fallback
      : mergeMessages(fallback, (await import(`../messages/${locale}.json`)).default);
  return { locale, messages };
});

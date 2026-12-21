import { getRequestConfig } from "next-intl/server";
import { getAccessToken } from "@/auth";
import { browserLocale, readProfileLocale } from "@/lib/locale";
import { defaultLocale } from "./config";
import { mergeMessages } from "./merge";

/**
 * No language in the address: routes stay as designed (/courses, /labs …). The signed-in user's
 * profile decides, then the cookie, then Accept-Language, then `uz` (D-19.20). The cookie follows
 * the profile: it is written at sign-in (auth.ts) and by the switcher (lib/actions/locale.ts).
 *
 * Every Uzbek key is there in every language: a key missing in ru/en shows its Uzbek text (the
 * build's catalogue check, D-19.2, keeps that from shipping).
 */
export default getRequestConfig(async () => {
  const fallback = await browserLocale();
  const token = await getAccessToken().catch(() => null);
  const locale = (token ? await readProfileLocale(token, fallback) : null) ?? fallback;
  const uz = (await import(`../messages/${defaultLocale}.json`)).default;
  const messages =
    locale === defaultLocale
      ? uz
      : mergeMessages(uz, (await import(`../messages/${locale}.json`)).default);
  return { locale, messages };
});

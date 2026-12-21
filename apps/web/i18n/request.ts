import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound, unstable_rethrow } from "next/navigation";
import * as rootParams from "next/root-params";
import { defaultLocale, TIME_ZONE } from "./config";
import { mergeMessages } from "./merge";
import { routing } from "./routing";

/**
 * The language of the request (D-19.10): an explicit `locale` (`getTranslations({ locale })`),
 * else the `[locale]` segment through `next/root-params` (next-intl's blog "Next.js root params").
 * Server Actions and Route Handlers have no root params yet (Next.js docs, next/root-params);
 * there the language the proxy resolved for the request (`requestLocale`) stands in.
 * An unknown segment value ends in the not-found page.
 *
 * ru and en are merged over uz, so a missing or empty translation shows the Uzbek text.
 */
export default getRequestConfig(async ({ locale: explicit, requestLocale }) => {
  const requested = explicit ?? (await segmentLocale()) ?? (await requestLocale);
  if (requested !== undefined && !hasLocale(routing.locales, requested)) notFound();
  const locale = requested ?? defaultLocale;
  const fallback = (await import(`../messages/${defaultLocale}.json`)).default;
  const messages =
    locale === defaultLocale
      ? fallback
      : mergeMessages(fallback, (await import(`../messages/${locale}.json`)).default);
  return { locale, messages, timeZone: TIME_ZONE };
});

async function segmentLocale(): Promise<string | undefined> {
  try {
    return await rootParams.locale();
  } catch (error) {
    unstable_rethrow(error);
    return undefined;
  }
}

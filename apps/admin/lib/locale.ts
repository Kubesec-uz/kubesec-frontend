import "server-only";
import { createApiClient, unwrap } from "@kubesec/api-client";
import { cookies, headers } from "next/headers";
import { chooseLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "@/i18n/config";

/** The profile's language is asked for before every page; a slow API must not hold the page long. */
const PROFILE_TIMEOUT_MS = 5_000;

/**
 * The language saved in the profile (`GET /api/v1/me/settings`), or `null` when it cannot be read.
 * `asked` goes out as Accept-Language: a profile that does not exist yet starts with the language
 * the admin sees now (backend D-198). The client is made here, not with `lib/api.ts`, whose
 * Accept-Language comes from the page's language, which this decides.
 */
export async function readProfileLocale(token: string, asked: Locale): Promise<Locale | null> {
  const api = createApiClient({
    baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
    token,
    locale: asked,
    fetch: (request) => fetch(request, { signal: AbortSignal.timeout(PROFILE_TIMEOUT_MS) }),
  });
  try {
    return (await unwrap(api.GET("/api/v1/me/settings"))).locale;
  } catch (error) {
    console.error("profile language:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** The language without the profile: the cookie's, else the browser's, else `uz`. */
export async function browserLocale(): Promise<Locale> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return chooseLocale({
    cookie: jar.get(LOCALE_COOKIE)?.value,
    acceptLanguage: head.get("accept-language"),
  });
}

/**
 * Keeps the choice in the `NEXT_LOCALE` cookie for a year. Only where cookies can be written:
 * Server Actions and Route Handlers (the sign-in callback).
 */
export async function rememberLocale(locale: Locale) {
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
}

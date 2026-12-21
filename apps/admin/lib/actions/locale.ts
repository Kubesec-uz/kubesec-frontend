"use server";

import type { ActionResult } from "@kubesec/api-client/result";
import { isLocale } from "@/i18n/config";
import { submit } from "@/lib/api";
import { rememberLocale } from "@/lib/locale";

/**
 * The switcher (D-19.21): saves the language to the profile, which decides while signed in, and
 * to the cookie, which decides before signing in. Writing a cookie in a Server Action renders the
 * current page again in the same answer, so the page changes language where it is.
 */
export async function changeLocale(locale: string): Promise<ActionResult> {
  if (!isLocale(locale)) return { ok: false, error: "validation" };
  const result = await submit((api) => api.PATCH("/api/v1/me/settings", { body: { locale } }));
  if (result.ok) await rememberLocale(locale);
  return result;
}

"use server";

import { getSessionUser } from "@/auth";
import { submit } from "@/lib/api";
import { isLocale, type Locale } from "./config";
import { dropLocaleOffer, localeOffer, rememberProfileLocale } from "./profile-locale";

/**
 * Saves the switcher's choice to the signed-in user's profile (PATCH /api/v1/me/settings) and
 * keeps it for the proxy. Whether it was saved; signed out there is nothing to save. A choice
 * made here also answers an open offer from the sign-in page (D-19.50).
 */
export async function saveProfileLocale(locale: string): Promise<boolean> {
  if (!isLocale(locale) || !(await getSessionUser())) return false;
  const result = await submit((api) => api.PATCH("/api/v1/me/settings", { body: { locale } }));
  if (result.ok) {
    await rememberProfileLocale(locale);
    await dropLocaleOffer();
  }
  return result.ok;
}

/**
 * Answers the offer of a language picked on the sign-in page (D-19.50). Yes saves it to the
 * profile; no saves the profile's own language again, which also gives it back to Keycloak
 * (backend D-218), so the next sign-in does not ask. The language the profile now has, or
 * `null` when nothing was saved (no offer, signed out, or the API refused).
 */
export async function answerLocaleOffer(accept: boolean): Promise<Locale | null> {
  const offer = await localeOffer();
  if (!offer || !(await getSessionUser())) {
    await dropLocaleOffer();
    return null;
  }
  let locale: Locale = offer;
  if (!accept) {
    const current = await submit((api) => api.GET("/api/v1/me/settings"));
    if (!current.ok) return null;
    locale = current.data.locale;
  }
  const result = await submit((api) => api.PATCH("/api/v1/me/settings", { body: { locale } }));
  if (!result.ok) return null;
  await rememberProfileLocale(locale);
  await dropLocaleOffer();
  return locale;
}

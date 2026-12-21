"use server";

import { getSessionUser } from "@/auth";
import { submit } from "@/lib/api";
import { isLocale } from "./config";
import { rememberProfileLocale } from "./profile-locale";

/**
 * Saves the switcher's choice to the signed-in user's profile (PATCH /api/v1/me/settings) and
 * keeps it for the proxy. Whether it was saved; signed out there is nothing to save.
 */
export async function saveProfileLocale(locale: string): Promise<boolean> {
  if (!isLocale(locale) || !(await getSessionUser())) return false;
  const result = await submit((api) => api.PATCH("/api/v1/me/settings", { body: { locale } }));
  if (result.ok) await rememberProfileLocale(locale);
  return result.ok;
}

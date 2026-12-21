"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { submit } from "@/lib/api";
import { routes } from "@/lib/routes";

export async function markNotificationsRead(): Promise<ActionResult> {
  const result = await submit((api) => api.POST("/api/v1/me/notifications/read", { body: {} }));
  // The unread dot is in every page's header.
  if (result.ok) revalidateLocalized("/", "layout");
  return result;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Saves "Shaxsiy ma'lumotlar"; an empty field clears the value. */
export async function saveProfile(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const github = text(form, "github").replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "");
  const result = await submit((api) =>
    api.PATCH("/api/v1/me", {
      body: {
        displayName: text(form, "name"),
        headline: text(form, "role") || null,
        city: text(form, "city") || null,
        githubUsername: github.replace(/\/$/, "") || null,
        skills: text(form, "skills")
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
      },
    }),
  );
  if (result.ok) revalidateLocalized(routes.settings);
  return result;
}

export async function savePreference(preference: Schemas["Preference"]): Promise<ActionResult> {
  return submit((api) => api.PUT("/api/v1/me/notification-preferences", { body: [preference] }));
}

export async function setProfilePublic(profilePublic: boolean): Promise<ActionResult> {
  return submit((api) => api.PATCH("/api/v1/me/settings", { body: { profilePublic } }));
}

/**
 * Sends the "confirm your e-mail" message again. `conflict` means the address is confirmed
 * already, `rateLimited` that the last message is less than a minute old.
 */
export async function resendVerification(): Promise<ActionResult> {
  return submit((api) => api.POST("/api/v1/me/email-verification"));
}

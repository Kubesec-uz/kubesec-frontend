import "server-only";
import { cache } from "react";
import { load, loadOptional } from "@/lib/api";
import { uuidParam } from "@/lib/params";

/** One challenge; asked for once per page, also when the title needs it too. */
export const loadCtfChallenge = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/admin/ctf/challenges/{id}", { params: { path: { id } } }));
});

export const loadCtfEvent = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/admin/ctf/events/{id}", { params: { path: { id } } }));
});

/**
 * The lab templates an `instance` challenge can start: every template that is not a playground.
 * Without the labs service the list is empty and the form says that none can be chosen.
 */
export async function loadCtfTemplates(): Promise<{ id: string; title: string }[]> {
  const overview = await loadOptional((api) => api.GET("/api/v1/admin/labs"));
  return (overview?.templates ?? [])
    .filter((template) => !template.playground)
    .map(({ id, title }) => ({ id, title }));
}

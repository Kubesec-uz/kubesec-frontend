"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { revalidateLocalized } from "@/lib/revalidate";
import { submit } from "@/lib/api";
import { routes } from "@/lib/routes";

/**
 * The lab session's changes (step 13 contract). Every answer is the session (or the run) as the
 * API returns it; the page then follows the session's event stream. The access token stays on the
 * server: the browser gets the terminal's address with its single-use ticket, never the token.
 */

const session = (id: string) => ({ params: { path: { id } } });

/** Starts a lesson's lab (`lessonId`), or a playground or a catalogue lab (no lesson). */
export async function startLab(
  templateId: string,
  lessonId: string | null,
): Promise<ActionResult<Schemas["LabSession"]>> {
  const result = await submit((client) =>
    client.POST("/api/v1/labs/sessions", { body: { templateId, lessonId } }),
  );
  if (result.ok && !lessonId) revalidateLocalized(routes.playServers);
  return result;
}

/** "Tekshirish": runs every check; `answers` carries the values of the `answer` checks. */
export async function runLabChecks(
  id: string,
  answers: Record<string, string>,
): Promise<ActionResult<Schemas["CheckRun"]>> {
  return submit((client) =>
    client.POST("/api/v1/labs/sessions/{id}/checks", { ...session(id), body: { answers } }),
  );
}

export async function extendLab(id: string): Promise<ActionResult<Schemas["LabSession"]>> {
  return submit((client) => client.POST("/api/v1/labs/sessions/{id}/extend", session(id)));
}

export async function stopLab(id: string): Promise<ActionResult<Schemas["LabSession"]>> {
  const result = await submit((client) =>
    client.POST("/api/v1/labs/sessions/{id}/stop", session(id)),
  );
  if (result.ok) revalidateLocalized(routes.playServers);
  return result;
}

/** A fresh single-use ticket for one terminal connection (valid for 60 s). */
export async function labTerminalTicket(
  id: string,
): Promise<ActionResult<Schemas["TerminalTicket"]>> {
  return submit((client) => client.POST("/api/v1/labs/sessions/{id}/terminal", session(id)));
}

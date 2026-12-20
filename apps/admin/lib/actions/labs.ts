"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change, submit } from "@/lib/api";
import { routes } from "@/lib/navigation";

const byId = (id: string) => ({ params: { path: { id } } });
const version = (id: string, v: number) => ({ params: { path: { id, version: v } } });

/** Stops a learner's session (reason `admin`; core-api writes the audit row). */
export async function stopLabSession(id: string): Promise<ActionResult> {
  return change((api) => api.POST("/api/v1/admin/labs/sessions/{id}/stop", byId(id)));
}

/** Replaces the limits and the kill switch. */
export async function saveLabSettings(settings: Schemas["LabSettings"]): Promise<ActionResult> {
  return change((api) => api.PUT("/api/v1/admin/labs/settings", { body: settings }));
}

/** Validates YAML without saving: every error with its line and column. */
export async function validateTemplate(
  source: string,
): Promise<ActionResult<Schemas["TemplateValidation"]>> {
  return submit((api) => api.POST("/api/v1/admin/labs/templates/validate", { body: { source } }));
}

/** Creates a template (version 1, draft) and opens its editor. */
export async function createTemplate(source: string): Promise<ActionResult> {
  const result = await change((api) =>
    api.POST("/api/v1/admin/labs/templates", { body: { source } }),
  );
  if (!result.ok) return result;
  redirect(routes.labTemplate(result.data.id));
}

/** Saves YAML as the template's next version (draft) and opens it. */
export async function saveTemplate(id: string, source: string): Promise<ActionResult> {
  const result = await change((api) =>
    api.PUT("/api/v1/admin/labs/templates/{id}", { ...byId(id), body: { source } }),
  );
  if (!result.ok) return result;
  redirect(routes.labTemplate(id));
}

export async function setTemplateStatus(
  id: string,
  v: number,
  status: Schemas["TemplateStatus"],
): Promise<ActionResult> {
  return change((api) =>
    api.PUT("/api/v1/admin/labs/templates/{id}/versions/{version}/status", {
      ...version(id, v),
      body: { status },
    }),
  );
}

/** "Sinov sessiyasini boshlash": a session for the calling administrator that never counts. */
export async function startTestRun(
  id: string,
  v: number,
): Promise<ActionResult<Schemas["LabSession"]>> {
  return change((api) =>
    api.POST("/api/v1/admin/labs/templates/{id}/versions/{version}/test-runs", version(id, v)),
  );
}

"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change } from "@/lib/api";
import { routes } from "@/lib/navigation";

/** Asks the worker for a CSV file and opens the list where it appears. */
export async function createExport(body: Schemas["ExportSpec"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/exports", { body }));
  if (!result.ok) return result;
  redirect(routes.exports);
}

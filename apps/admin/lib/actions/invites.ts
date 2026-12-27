"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { change } from "@/lib/api";

/** Makes an invite code. Only this answer has the code itself: core-api keeps a hash. */
export async function createInvite(
  body: Schemas["CreateInviteCode"],
): Promise<ActionResult<Schemas["CreatedInviteCode"]>> {
  return change((api) => api.POST("/api/v1/admin/invite-codes", { body }));
}

/** Takes a code back: nobody else can sign up with it, and those who did keep their accounts. */
export async function revokeInvite(id: string): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/invite-codes/{id}/revoke", { params: { path: { id } } }),
  );
}

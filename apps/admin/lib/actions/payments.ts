"use server";

import type { ActionResult } from "@kubesec/api-client/result";
import { change } from "@/lib/api";

export async function refundPayment(id: string, reason: string): Promise<ActionResult> {
  return change((api) =>
    api.POST("/api/v1/admin/payments/{id}/refund", {
      params: { path: { id } },
      body: { reason },
    }),
  );
}

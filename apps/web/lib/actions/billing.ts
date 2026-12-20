"use server";

import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { submit } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";

/**
 * Makes the order and sends the browser to the payment provider. Without billing it refuses before
 * calling the API, whose checkout route then does not exist (D-118).
 */
export async function startCheckout(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  if (!billingEnabled()) return { ok: false, error: "notFound" };
  const period = form.get("period") === "yearly" ? "yearly" : "monthly";
  const provider = form.get("method") === "click" ? "click" : "payme";
  // The same order for a repeated form, a new one after another choice.
  const key = `${String(form.get("key"))}-${period}-${provider}`.slice(0, 100);
  const result = await submit((api) =>
    api.POST("/api/v1/checkout", {
      params: { header: { "Idempotency-Key": key } },
      body: { plan: "pro", period, provider },
    }),
  );
  if (!result.ok) return result;
  redirect(result.data.redirectUrl);
}

import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";

export async function generateMetadata(): Promise<Metadata> {
  if (!billingEnabled()) notFound();
  const t = await getTranslations("checkout");
  return { title: t("title") };
}

/** Checkout.dc.html — header, no footer. Not served without billing (D-118). */
export default async function CheckoutPage() {
  if (!billingEnabled()) notFound();
  const plans = await load((api) => api.GET("/api/v1/plans"));
  const prices = plans.find((plan) => plan.code === "pro")?.prices ?? [];
  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content max-w-[1100px] px-6 pt-14 pb-20">
        <CheckoutForm prices={prices} attempt={randomUUID()} />
      </main>
    </>
  );
}

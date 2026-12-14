import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageGlow } from "@/components/page-glow";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("checkout");
  return { title: t("title") };
}

/** Billing API pending: the form posts to a no-op action. */
async function startPayment() {
  "use server";
}

/** Checkout.dc.html — header, no footer. */
export default function CheckoutPage() {
  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content max-w-[1100px] px-6 pt-14 pb-20">
        <CheckoutForm action={startPayment} />
      </main>
    </>
  );
}

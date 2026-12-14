"use client";

import { Button, Field, Input, RadioCard, RadioCardGroup } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

const PERIODS = ["monthly", "yearly"] as const;
const METHODS = ["payme", "click", "card"] as const;

/**
 * Checkout.dc.html: period and payment method on the left, order summary on the right.
 * Payment redirects to the provider once the billing API exists (`action`).
 */
export function CheckoutForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const t = useTranslations("checkout");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("monthly");

  return (
    <form action={action} className="flex flex-wrap items-start gap-8">
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
        <h1 className="font-heading text-38 text-fg m-0 font-bold">{t("title")}</h1>
        <span id="checkout-period" className="text-13 tracking-8 text-subtle font-semibold">
          {t("period")}
        </span>
        <RadioCardGroup
          name="period"
          value={period}
          onValueChange={(value) => setPeriod(value as (typeof PERIODS)[number])}
          aria-labelledby="checkout-period"
        >
          {PERIODS.map((id) => (
            <RadioCard
              key={id}
              value={id}
              title={t(`periods.${id}.title`)}
              description={t(`periods.${id}.price`)}
            />
          ))}
        </RadioCardGroup>
        <span id="checkout-method" className="text-13 tracking-8 text-subtle font-semibold">
          {t("method")}
        </span>
        <RadioCardGroup name="method" defaultValue="payme" aria-labelledby="checkout-method">
          {METHODS.map((id) => (
            <RadioCard
              key={id}
              value={id}
              title={t(`methods.${id}.title`)}
              description={t(`methods.${id}.text`)}
            />
          ))}
        </RadioCardGroup>
        <p className="text-14 text-subtle m-0 leading-[1.6]">{t("secure")}</p>
      </div>

      <aside
        aria-labelledby="checkout-order"
        className="rounded-card-large border-line-strong bg-surface box-content flex max-w-[400px] min-w-0 flex-[1_1_340px] flex-col gap-3.5 border p-6"
      >
        <h2 id="checkout-order" className="font-heading text-20 text-fg m-0 font-bold">
          {t("orderTitle")}
        </h2>
        <dl className="text-15 m-0 flex flex-col gap-3.5">
          <div className="text-muted flex justify-between">
            <dt>{t(`periods.${period}.summary`)}</dt>
            <dd className="text-fg m-0 font-mono">{t("price")}</dd>
          </div>
          <div className="text-muted flex justify-between">
            <dt>{t("discount")}</dt>
            <dd className="text-fg m-0 font-mono">{t("discountValue")}</dd>
          </div>
          <div aria-hidden="true" className="bg-line h-px" />
          <div className="text-fg flex justify-between font-semibold">
            <dt>{t("total")}</dt>
            <dd className="m-0 font-mono">{t("price")}</dd>
          </div>
        </dl>
        <Field label={t("promo")}>
          <Input size="md" name="promo" placeholder={t("promoPlaceholder")} />
        </Field>
        <Button type="submit" size="xl" className="w-full py-[14px]">
          {t("pay")}
        </Button>
      </aside>
    </form>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, EmptyState, RadioCard, RadioCardGroup } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { EmptyLink } from "@/components/empty-results";
import { FormError } from "@/components/form-error";
import { startCheckout } from "@/lib/actions/billing";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

const PERIODS: Schemas["Period"][] = ["monthly", "yearly"];
const METHODS: Schemas["Provider"][] = ["payme", "click"];

/**
 * Checkout.dc.html: period and payment method on the left, order summary on the right. The order
 * is made by the API, then the browser goes to the provider's page. The design's card method,
 * promo code and discount are left out: the API has none of them (docs/decisions.md).
 */
export function CheckoutForm({
  prices,
  attempt,
}: {
  prices: Schemas["PlanPrice"][];
  /** New for every page view: sending the form twice (double click, retry) makes one order. */
  attempt: string;
}) {
  const t = useTranslations("checkout");
  const f = useFormat();
  const onSale = PERIODS.filter((id) => prices.some((price) => price.period === id));
  const [period, setPeriod] = useState(onSale[0]);
  const [result, action, pending] = useActionState(startCheckout, null as ActionResult | null);

  if (!period)
    return (
      <EmptyState
        title={t("unavailable")}
        action={<EmptyLink href={routes.pricing}>{t("backToPricing")}</EmptyLink>}
      />
    );
  const amount = (id: Schemas["Period"]) =>
    f.money(prices.find((price) => price.period === id)?.amountTiyin ?? 0);

  return (
    <form action={action} className="flex flex-wrap items-start gap-8">
      <input type="hidden" name="key" value={attempt} />
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
        <h1 className="font-heading text-38 text-fg m-0 font-bold">{t("title")}</h1>
        <span id="checkout-period" className="text-13 tracking-8 text-subtle font-semibold">
          {t("period")}
        </span>
        <RadioCardGroup
          name="period"
          value={period}
          onValueChange={(value) => setPeriod(onSale.find((id) => id === value))}
          aria-labelledby="checkout-period"
        >
          {onSale.map((id) => (
            <RadioCard
              key={id}
              value={id}
              title={t(`periods.${id}.title`)}
              description={t(`periods.${id}.price`, { price: amount(id) })}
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
            <dd className="text-fg m-0 font-mono">{amount(period)}</dd>
          </div>
          <div aria-hidden="true" className="bg-line h-px" />
          <div className="text-fg flex justify-between font-semibold">
            <dt>{t("total")}</dt>
            <dd className="m-0 font-mono">{amount(period)}</dd>
          </div>
        </dl>
        <FormError result={result} />
        <Button
          type="submit"
          size="xl"
          loading={pending}
          loadingText={t("pending")}
          className="w-full py-[14px]"
        >
          {t("pay")}
        </Button>
      </aside>
    </form>
  );
}

import { formatDateTime, formatSum } from "@kubesec/api-client/format";
import { Button, cn } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { PageGlow } from "@/components/page-glow";
import { load } from "@/lib/api";
import { billingEnabled } from "@/lib/billing";
import { uuidParam } from "@/lib/params";
import { localizedHref, routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  if (!billingEnabled()) notFound();
  const t = await getTranslations("checkout.result");
  return { title: t("title") };
}

/**
 * Where Payme and Click send the buyer back. Not designed; built from the checkout summary. Only
 * the provider's call to the API makes an order paid, so this page just shows its status.
 */
export default async function OrderPage({ params }: { params: Promise<{ order: string }> }) {
  if (!billingEnabled()) notFound();
  const id = uuidParam((await params).order);
  const [t, locale] = await Promise.all([getTranslations("checkout"), getLocale()]);
  const orders = await load((api) => api.GET("/api/v1/me/orders"));
  const order = orders.find((item) => item.id === id);
  if (!order) notFound();
  const { status } = order;
  const rows = [
    [t(`periods.${order.period}.summary`), t(`methods.${order.provider}.title`)],
    [t("result.amount"), formatSum(order.amountTiyin)],
    [t("result.date"), formatDateTime(order.paidAt ?? order.createdAt)],
    [t("result.order"), order.id],
  ];

  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content flex max-w-[560px] flex-col gap-6 px-6 pt-14 pb-20">
        <div className="flex flex-col gap-3">
          <h1
            className={cn(
              "font-heading text-38 m-0 font-bold",
              status === "paid" ? "text-green" : "text-fg",
            )}
          >
            {t(`result.${status}.title`)}
          </h1>
          <p className="text-16 text-muted m-0 leading-[1.6]">{t(`result.${status}.text`)}</p>
        </div>
        <dl className="rounded-card-large border-line-strong bg-surface text-15 m-0 flex flex-col gap-3.5 border p-6">
          {rows.map(([label, value]) => (
            <div key={label} className="text-muted flex flex-wrap justify-between gap-x-4 gap-y-1">
              <dt>{label}</dt>
              <dd className="text-fg m-0 font-mono break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-3">
          {status === "pending" ? (
            <Button asChild size="lg">
              {/* A full load: the status comes from the server. */}
              <a href={localizedHref(locale, `${routes.checkout}/${order.id}`)}>
                {t("result.refresh")}
              </a>
            </Button>
          ) : null}
          {status === "cancelled" ? (
            <Button asChild size="lg">
              <Link href={routes.checkout}>{t("result.retry")}</Link>
            </Button>
          ) : null}
          <Button asChild size="lg" variant={status === "paid" ? undefined : "outline"}>
            <Link href={routes.courses}>{t("result.courses")}</Link>
          </Button>
        </div>
      </main>
    </>
  );
}

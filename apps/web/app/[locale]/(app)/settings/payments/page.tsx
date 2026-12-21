import { Badge, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { LearnerHeader } from "@/components/app/learner-header";
import { EmptyLink, EmptyResults } from "@/components/empty-results";
import { load } from "@/lib/api";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("payments");
  return { title: t("title") };
}

const TONE = { paid: "green", pending: "warning", cancelled: "muted", refunded: "blue" } as const;

/** "To'lovlar tarixi" — /settings/payments. Not designed; a plain table in the settings' frame. */
export default async function PaymentsPage() {
  const [orders, t, tc, tm, te, f] = await Promise.all([
    load((api) => api.GET("/api/v1/me/orders")),
    getTranslations("payments"),
    getTranslations("common"),
    getTranslations("checkout.methods"),
    getTranslations("empty"),
    getLocale().then(formatters),
  ]);

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="payments-title"
          className="mx-auto box-content flex max-w-[900px] flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="payments-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p className="text-16 text-muted m-0">{t("subtitle")}</p>
        </section>
      </div>
      <main className="mx-auto box-content max-w-[900px] px-6 pt-2 pb-16">
        {orders.length === 0 ? (
          <EmptyResults
            title={t("empty")}
            action={<EmptyLink href={routes.pricing}>{te("pricing")}</EmptyLink>}
          />
        ) : (
          <DataTable
            caption={t("table")}
            rows={orders}
            rowKey={(order) => order.id}
            columns={[
              {
                key: "date",
                header: t("cols.date"),
                cell: (order) => f.date(order.paidAt ?? order.createdAt),
                className: "text-muted font-mono",
              },
              {
                key: "plan",
                header: t("cols.plan"),
                cell: (order) => `${tc(`plans.${order.plan}`)} · ${t(`periods.${order.period}`)}`,
                className: "text-fg",
              },
              {
                key: "method",
                header: t("cols.method"),
                cell: (order) => tm(`${order.provider}.title`),
                className: "text-muted",
              },
              {
                key: "status",
                header: t("cols.status"),
                cell: (order) => (
                  <Badge tone={TONE[order.status]}>{t(`statuses.${order.status}`)}</Badge>
                ),
              },
              {
                key: "amount",
                header: t("cols.amount"),
                cell: (order) => f.money(order.amountTiyin),
                align: "right",
                className: "text-fg font-mono",
              },
            ]}
          />
        )}
      </main>
    </>
  );
}

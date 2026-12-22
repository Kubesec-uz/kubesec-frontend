import { AdminPageHeader, Badge, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentLang } from "@/components/content";
import { Facts } from "@/components/facts";
import { Panel } from "@/components/panel";
import { RefundButton } from "@/components/payments/refund-button";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { uuidParam } from "@/lib/params";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { orderTone, refundTone } from "@/lib/tones";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("payment");
  return { title: t("title") };
}

/** /payments/[id] — not designed: the order, the provider's transactions and the refunds. */
export default async function PaymentPage({ params }: Props) {
  const id = uuidParam((await params).id);
  const [detail, t, tp, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/payments/{id}", { params: { path: { id } } })),
    getTranslations("payment"),
    getTranslations("payments"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const when = (value: string | null | undefined) => (value ? f.dateTime(value) : "—");
  const { payment, transactions, refunds } = detail;

  return (
    <>
      <AdminPageHeader
        title={`${t("title")} #${payment.id.slice(-8)}`}
        subtitle={t("breadcrumb")}
        actions={
          <>
            <Badge tone={orderTone[payment.status]}>{tp(`status.${payment.status}`)}</Badge>
            {detail.refundable ? (
              <RefundButton id={payment.id} amount={f.money(payment.amountTiyin)} />
            ) : null}
          </>
        }
      />
      <Panel id="payment" title={t("order")}>
        <Facts
          rows={[
            {
              label: tp("columns.user"),
              value: (
                <Link
                  href={routes.user(payment.userId)}
                  lang={payment.userName ? contentLang(payment) : undefined}
                  className="text-accent hover:text-accent-hover"
                >
                  {payment.userName ?? detail.userEmail ?? payment.userId}
                </Link>
              ),
            },
            {
              label: tp("columns.plan"),
              value: `${tp(`plan.${payment.plan}`)} · ${tp(`period.${payment.period}`)}`,
            },
            { label: tp("columns.method"), value: tp(`provider.${payment.provider}`) },
            { label: tp("columns.amount"), value: f.money(payment.amountTiyin) },
            { label: tp("columns.created"), value: when(payment.createdAt) },
            { label: t("paidAt"), value: when(detail.paidAt) },
            { label: t("cancelledAt"), value: when(detail.cancelledAt) },
            { label: t("refundedAt"), value: when(detail.refundedAt) },
            { label: t("id"), value: <span className="font-mono">{payment.id}</span> },
          ]}
        />
      </Panel>
      {transactions.length > 0 ? (
        <DataTable
          caption={t("transactions")}
          minWidth={760}
          rows={transactions}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "providerTxnId",
              header: t("columns.transaction"),
              className: `${primaryCell} font-mono`,
            },
            {
              key: "state",
              header: t("columns.state"),
              className: bodyCell,
              cell: (row) => t(`state.${row.state}`),
            },
            {
              key: "created",
              header: t("columns.created"),
              className: bodyCell,
              cell: (row) => when(row.createdAt),
            },
            {
              key: "performed",
              header: t("columns.performed"),
              className: bodyCell,
              cell: (row) => when(row.performedAt),
            },
            {
              key: "cancelled",
              header: t("columns.cancelled"),
              className: bodyCell,
              cell: (row) => when(row.cancelledAt),
            },
          ]}
        />
      ) : null}
      {refunds.length > 0 ? (
        <DataTable
          caption={t("refunds")}
          minWidth={760}
          rows={refunds}
          rowKey={(row) => row.id}
          columns={[
            { key: "reason", header: t("columns.refund"), className: primaryCell },
            {
              key: "status",
              header: t("columns.state"),
              cell: (row) => (
                <Badge tone={refundTone[row.status]} className={cellBadge}>
                  {t(`refundStatus.${row.status}`)}
                </Badge>
              ),
            },
            {
              key: "created",
              header: t("columns.created"),
              className: bodyCell,
              cell: (row) => when(row.createdAt),
            },
            {
              key: "failure",
              header: t("columns.failure"),
              className: bodyCell,
              cell: (row) => (row.failure ? t(`refundFailure.${row.failure}`) : "—"),
            },
          ]}
        />
      ) : null}
    </>
  );
}

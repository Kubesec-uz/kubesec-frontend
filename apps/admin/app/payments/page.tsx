import { AdminPageHeader, Badge, Button, DataTable, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { payments, paymentStats, paymentTone } from "@/lib/mock/payments";
import { missingTarget } from "@/lib/mock/targets";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { outlineButton } from "@/lib/buttons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("payments");
  return { title: t("title") };
}

/** AdminPayments.dc.html — /payments. "Eksport (CSV)" is `#` until the API exists. */
export default async function PaymentsPage() {
  const t = await getTranslations("payments");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild {...outlineButton}>
            <a href={missingTarget}>{t("export")}</a>
          </Button>
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {paymentStats.map((s) => (
          <StatTile key={s.key} label={t(`stats.${s.key}`)} value={s.value} />
        ))}
      </div>
      <DataTable
        caption={t("table")}
        minWidth={760}
        rows={payments}
        rowKey={(_, i) => String(i)}
        columns={[
          { key: "id", header: t("columns.transaction"), className: primaryCell },
          { key: "user", header: t("columns.user"), className: bodyCell },
          { key: "plan", header: t("columns.plan"), className: bodyCell },
          { key: "method", header: t("columns.method"), className: bodyCell },
          { key: "amount", header: t("columns.amount"), className: bodyCell },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <Badge tone={paymentTone[row.status]} className={cellBadge}>
                {t(`status.${row.status}`)}
              </Badge>
            ),
          },
        ]}
      />
    </>
  );
}

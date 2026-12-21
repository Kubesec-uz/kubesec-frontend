import type { Schemas } from "@kubesec/api-client";
import { Badge, DataTable } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { asContent } from "@/components/content";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { orderTone } from "@/lib/tones";

/** The table of AdminPayments.dc.html, also used on a user's page. */
export function PaymentsTable({ payments }: { payments: Schemas["AdminPayment"][] }) {
  const t = useTranslations("payments");
  const f = formatsFor(useLocale());
  return (
    <DataTable
      caption={t("table")}
      minWidth={760}
      rows={payments}
      rowKey={(row) => row.id}
      columns={[
        {
          key: "id",
          header: t("columns.transaction"),
          className: primaryCell,
          cell: (row) => (
            <Link
              href={routes.payment(row.id)}
              className="text-fg hover:text-accent-hover font-mono"
            >
              {/* UUIDv7: the start is the time, only the end tells two payments apart. */}
              {`#${row.id.slice(-8)}`}
            </Link>
          ),
        },
        {
          key: "user",
          header: t("columns.user"),
          className: bodyCell,
          cell: (row) => asContent(row.userName, row) ?? "—",
        },
        {
          key: "plan",
          header: t("columns.plan"),
          className: bodyCell,
          cell: (row) => `${t(`plan.${row.plan}`)} · ${t(`period.${row.period}`)}`,
        },
        {
          key: "method",
          header: t("columns.method"),
          className: bodyCell,
          cell: (row) => t(`provider.${row.provider}`),
        },
        {
          key: "amount",
          header: t("columns.amount"),
          className: bodyCell,
          cell: (row) => f.money(row.amountTiyin),
        },
        {
          key: "created",
          header: t("columns.created"),
          className: bodyCell,
          cell: (row) => f.dateTime(row.createdAt),
        },
        {
          key: "status",
          header: t("columns.status"),
          cell: (row) => (
            <Badge tone={orderTone[row.status]} className={cellBadge}>
              {t(`status.${row.status}`)}
            </Badge>
          ),
        },
      ]}
    />
  );
}

import type { Schemas } from "@kubesec/api-client";
import { formatNumber, formatSum } from "@kubesec/api-client/format";
import { AdminPageHeader, EmptyState, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ListSkeleton, Loading } from "@/components/skeletons";
import { EmptyAction } from "@/components/empty-action";
import { ExportButton } from "@/components/exports/export-button";
import { FilterLinks } from "@/components/filter-links";
import { Pager } from "@/components/pager";
import { PaymentsTable } from "@/components/payments/payments-table";
import { load } from "@/lib/api";
import { routes, withQuery } from "@/lib/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("payments");
  return { title: t("title") };
}

const STATUSES: Schemas["OrderStatus"][] = ["paid", "pending", "cancelled", "refunded"];

type Search = Promise<{ status?: string; cursor?: string }>;

/** AdminPayments.dc.html — /payments, with the filter pills of AdminUsers. */
export default function PaymentsPage(props: Parameters<typeof Payments>[0]) {
  const t = useTranslations("payments");
  return (
    <Loading fallback={<ListSkeleton title={t("title")} filters={STATUSES.length + 1} />}>
      <Payments {...props} />
    </Loading>
  );
}

async function Payments({ searchParams }: { searchParams: Search }) {
  const { status: wanted, cursor } = await searchParams;
  const status = STATUSES.find((key) => key === wanted);
  const [payments, stats, t] = await Promise.all([
    load((api) =>
      api.GET("/api/v1/admin/payments", { params: { query: { status, cursor, limit: 20 } } }),
    ),
    load((api) => api.GET("/api/v1/admin/payments/stats")),
    getTranslations("payments"),
  ]);
  const tiles = [
    { key: "revenue", value: formatSum(stats.revenueTiyin30d) },
    { key: "subscriptions", value: formatNumber(stats.activeSubscriptions) },
    { key: "cancelled", value: formatNumber(stats.cancelled) },
    { key: "refunded", value: formatNumber(stats.refunded) },
  ] as const;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={<ExportButton spec={{ kind: "payments", status }}>{t("export")}</ExportButton>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {tiles.map(({ key, value }) => (
          <StatTile key={key} label={t(`stats.${key}`)} value={value} />
        ))}
      </div>
      <FilterLinks
        label={t("filters")}
        items={[undefined, ...STATUSES].map((key) => ({
          key: key ?? "all",
          label: key ? t(`status.${key}`) : t("all"),
          href: withQuery(routes.payments, { status: key }),
          active: key === status,
        }))}
      />
      {payments.items.length ? (
        <PaymentsTable payments={payments.items} />
      ) : (
        <EmptyState
          title={t("empty")}
          action={<EmptyAction filtered={!!status} listHref={routes.payments} />}
        />
      )}
      <Pager path={routes.payments} query={{ status }} cursor={cursor} next={payments.nextCursor} />
    </>
  );
}

import { AdminPageHeader, Badge, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { AutoRefresh } from "@/components/exports/auto-refresh";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { exportTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exports");
  return { title: t("title") };
}

/** /exports — not designed: the CSV files this admin asked for; the API deletes them after a day. */
export default async function ExportsPage() {
  const t = await getTranslations("exports");
  const f = formatsFor(await getLocale());
  const files = await load((api) => api.GET("/api/v1/admin/exports"));
  const running = files.some(({ status }) => status === "queued" || status === "running");
  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      {running ? <AutoRefresh /> : null}
      {files.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <DataTable
          caption={t("table")}
          minWidth={760}
          rows={files}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "kind",
              header: t("columns.kind"),
              className: primaryCell,
              cell: (row) => t(`kind.${row.spec.kind}`),
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={exportTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
            {
              key: "rows",
              header: t("columns.rows"),
              className: bodyCell,
              cell: (row) => (row.rows == null ? "—" : f.number(row.rows)),
            },
            {
              key: "created",
              header: t("columns.created"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.createdAt),
            },
            {
              key: "expires",
              header: t("columns.expires"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.expiresAt),
            },
            {
              key: "file",
              header: t("columns.file"),
              cell: (row) =>
                row.status === "done" ? (
                  <a
                    href={routes.exportFile(row.id)}
                    download
                    className="touch-target text-accent hover:text-accent-hover"
                  >
                    {t("download")}
                  </a>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      )}
    </>
  );
}

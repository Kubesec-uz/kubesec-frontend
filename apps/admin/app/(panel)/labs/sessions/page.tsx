import type { Schemas } from "@kubesec/api-client";
import { formatDateTime } from "@kubesec/api-client/format";
import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { StopSession } from "@/components/labs/session-list";
import { load } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { sessionStateTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("labs");
  return { title: t("sessionsTitle") };
}

const LIVE: Schemas["SessionState"][] = [
  "queued",
  "provisioning",
  "ready",
  "checking",
  "passed",
  "failed",
];

/** /labs/sessions — `GET /admin/labs/sessions` (newest first, at most 200); live ones can be stopped. */
export default async function LabSessionsPage() {
  const [sessions, t] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/labs/sessions")),
    getTranslations("labs"),
  ]);
  return (
    <>
      <AdminPageHeader
        title={t("sessionsTitle")}
        subtitle={t("sessionsSubtitle")}
        actions={
          <Button asChild {...outlineButton}>
            <Link href={routes.labs}>{t("title")}</Link>
          </Button>
        }
      />
      {sessions.length ? (
        <DataTable
          caption={t("sessionsTitle")}
          minWidth={900}
          rows={sessions}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "userName",
              header: t("columns.user"),
              className: `${primaryCell} wrap-anywhere`,
            },
            { key: "title", header: t("columns.template"), className: bodyCell },
            {
              key: "purpose",
              header: t("columns.purpose"),
              className: bodyCell,
              cell: (row) => t(`purpose.${row.purpose}`),
            },
            {
              key: "state",
              header: t("columns.state"),
              cell: (row) => (
                <Badge tone={sessionStateTone[row.state]} className={cellBadge}>
                  {t(`state.${row.state}`)}
                </Badge>
              ),
            },
            {
              key: "pool",
              header: t("columns.pool"),
              className: `${bodyCell} font-mono`,
              cell: (row) => row.pool ?? "—",
            },
            {
              key: "expiresAt",
              header: t("columns.expires"),
              className: bodyCell,
              cell: (row) => (row.expiresAt ? formatDateTime(row.expiresAt) : "—"),
            },
            {
              key: "actions",
              header: t("columns.actions"),
              hideHeader: true,
              cell: (row) => (LIVE.includes(row.state) ? <StopSession session={row} /> : null),
            },
          ]}
        />
      ) : (
        <EmptyState title={t("noSessions")} />
      )}
    </>
  );
}

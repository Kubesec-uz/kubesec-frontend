import { AdminPageHeader, Badge, Button, Card, DataTable, ProgressBar } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotAvailable } from "@/components/not-available";
import { SessionList } from "@/components/labs/session-list";
import { Panel } from "@/components/panel";
import {
  labPools,
  labSessions,
  labTemplates,
  missingTarget,
  poolCapacity,
  poolTone,
  templateTone,
} from "@/lib/mock/labs";
import { mocksEnabled } from "@/lib/mocks";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("labs");
  return { title: t("title") };
}

/**
 * AdminLabs.dc.html — /labs. `GET /admin/labs` answers 501 until the lab orchestrator exists, so
 * this is the design's sample data, and only when NEXT_PUBLIC_USE_MOCKS is on.
 */
export default async function LabsPage() {
  const t = await getTranslations("labs");
  if (!mocksEnabled) {
    return (
      <>
        <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
        <NotAvailable />
      </>
    );
  }
  const tp = await getTranslations("pools");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild>
            <a href={missingTarget}>{t("add")}</a>
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3.5">
        {labPools.map((pool) => (
          <Card
            key={pool.name}
            className="box-content flex min-w-0 flex-[1_1_220px] flex-col gap-2 p-[18px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-15 text-fg font-mono font-semibold">{pool.name}</span>
              <Badge tone={poolTone[pool.status]}>{tp(pool.status)}</Badge>
            </div>
            <span className="text-14 text-muted">{poolCapacity}</span>
            <ProgressBar
              value={pool.usage}
              label={t("usage", { pool: pool.name })}
              fill={pool.status === "high" ? "warning" : "success"}
              roundedFill
            />
          </Card>
        ))}
      </div>
      <DataTable
        caption={t("templates")}
        minWidth={760}
        rows={labTemplates}
        rowKey={(row) => row.manifest}
        columns={[
          { key: "title", header: t("columns.template"), className: primaryCell },
          { key: "course", header: t("columns.course"), className: bodyCell },
          { key: "manifest", header: t("columns.manifest"), className: bodyCell },
          { key: "avgTime", header: t("columns.avgTime"), className: bodyCell },
          { key: "success", header: t("columns.success"), className: bodyCell },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <Badge tone={templateTone[row.status]} className={cellBadge}>
                {t(`status.${row.status}`)}
              </Badge>
            ),
          },
        ]}
      />
      <Panel id="sessions" title={t("sessions")}>
        <SessionList sessions={labSessions} />
      </Panel>
    </>
  );
}

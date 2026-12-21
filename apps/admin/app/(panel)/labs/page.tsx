import type { Schemas } from "@kubesec/api-client";
import {
  AdminPageHeader,
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ProgressBar,
} from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { contentLang } from "@/components/content";
import { SessionList } from "@/components/labs/session-list";
import { KillSwitch, LimitsForm } from "@/components/labs/settings-forms";
import { Panel, PanelRow } from "@/components/panel";
import { load } from "@/lib/api";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { sessionStateTone, templateStatusTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("labs");
  return { title: t("title") };
}

/** Busy from this share of a pool's capacity on (the design's "Yuklama yuqori"). */
const HIGH = 0.7;

/**
 * AdminLabs.dc.html — /labs, from `GET /admin/labs`: the pools, the templates, the live sessions
 * (each can be stopped), and what the design does not draw but the brief asks for: sessions by
 * state, the kill switch and the limits.
 */
export default async function LabsPage() {
  const [overview, t] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/labs")),
    getTranslations("labs"),
  ]);
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild>
            <Link href={routes.newLabTemplate}>{t("add")}</Link>
          </Button>
        }
      />
      <Pools pools={overview.pools} />
      <Templates templates={overview.templates} />
      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel
          id="sessions"
          title={t("sessions")}
          className="box-content min-w-0 flex-[999_1_480px]"
        >
          {overview.activeSessions.length ? (
            <SessionList sessions={overview.activeSessions} />
          ) : (
            <p className="text-15 text-muted m-0">{t("noLive")}</p>
          )}
          <Link
            href={routes.labSessions}
            className="text-14 text-accent hover:text-accent-hover self-start"
          >
            {t("allSessions")}
          </Link>
        </Panel>
        <ByState counts={overview.sessionsByState} />
      </div>
      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel
          id="kill-switch"
          title={t("killSwitch.title")}
          className="box-content min-w-0 flex-[1_1_300px]"
        >
          <KillSwitch settings={overview.settings} />
        </Panel>
        <Panel
          id="limits"
          title={t("limits.title")}
          className="box-content min-w-0 flex-[999_1_480px]"
        >
          <LimitsForm settings={overview.settings} />
        </Panel>
      </div>
    </>
  );
}

async function Pools({ pools }: { pools: Schemas["PoolView"][] }) {
  const [t, tp] = await Promise.all([getTranslations("labs"), getTranslations("pools")]);
  if (!pools.length) return <EmptyState title={t("pool.none")} />;
  return (
    <ul aria-label={t("subtitle")} className="m-0 flex list-none flex-wrap gap-3.5 p-0">
      {pools.map((pool) => {
        const share = pool.capacity ? pool.environments / pool.capacity : 1;
        const status = !pool.healthy ? "unhealthy" : share >= HIGH ? "high" : "healthy";
        const version = pool.version ?? t(`pool.kind.${pool.kind}`);
        return (
          <Card
            asChild
            key={pool.name}
            className="box-content flex min-w-0 flex-[1_1_220px] flex-col gap-2 p-[18px]"
          >
            <li>
              <div className="flex items-center justify-between gap-2">
                <span className="text-15 text-fg font-mono font-semibold wrap-anywhere">
                  {pool.name}
                </span>
                <Badge
                  tone={status === "healthy" ? "green" : status === "high" ? "warning" : "danger"}
                >
                  {tp(status)}
                </Badge>
              </div>
              <span className="text-14 text-muted">
                {t("pool.capacity", { used: pool.environments, total: pool.capacity, version })}
              </span>
              <ProgressBar
                value={Math.min(100, share * 100)}
                label={t("usage", { pool: pool.name })}
                fill={status === "healthy" ? "success" : "warning"}
                roundedFill
              />
            </li>
          </Card>
        );
      })}
    </ul>
  );
}

async function Templates({ templates }: { templates: Schemas["TemplateSummary"][] }) {
  const t = await getTranslations("labs");
  if (!templates.length) return <EmptyState title={t("noTemplates")} />;
  return (
    <DataTable
      caption={t("templates")}
      minWidth={760}
      rows={templates}
      rowKey={(row) => row.id}
      columns={[
        {
          key: "title",
          header: t("columns.template"),
          className: primaryCell,
          cell: (row) => (
            <Link
              href={routes.labTemplate(row.id)}
              lang={contentLang(row)}
              className="text-fg hover:text-accent-hover"
            >
              {row.title}
            </Link>
          ),
        },
        {
          key: "course",
          header: t("columns.course"),
          className: bodyCell,
          cell: (row) => row.courseCode ?? "—",
        },
        {
          key: "manifest",
          header: t("columns.manifest"),
          className: `${bodyCell} font-mono`,
          cell: (row) => `${row.id} · v${row.version}`,
        },
        {
          key: "avgTime",
          header: t("columns.avgTime"),
          className: bodyCell,
          cell: (row) => (row.medianMinutes == null ? "—" : t("minutes", { n: row.medianMinutes })),
        },
        {
          key: "success",
          header: t("columns.success"),
          className: bodyCell,
          cell: (row) => (row.passRate == null ? "—" : t("percent", { n: row.passRate })),
        },
        {
          key: "status",
          header: t("columns.status"),
          cell: (row) => (
            <Badge tone={templateStatusTone[row.status]} className={cellBadge}>
              {t(`status.${row.status}`)}
            </Badge>
          ),
        },
      ]}
    />
  );
}

async function ByState({ counts }: { counts: Schemas["StateCount"][] }) {
  const t = await getTranslations("labs");
  return (
    <Panel id="by-state" title={t("byState")} className="box-content min-w-0 flex-[1_1_260px]">
      {counts.length ? (
        counts.map(({ state, count }) => (
          <PanelRow key={state}>
            <Badge tone={sessionStateTone[state]}>{t(`state.${state}`)}</Badge>
            <span className="text-fg font-mono tabular-nums">{count}</span>
          </PanelRow>
        ))
      ) : (
        <p className="text-15 text-muted m-0">{t("noLive")}</p>
      )}
    </Panel>
  );
}

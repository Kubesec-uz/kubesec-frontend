import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Facts } from "@/components/facts";
import { Pager } from "@/components/pager";
import { Panel, PanelRow } from "@/components/panel";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

const OUTCOME_TONE = { done: "green", pending: "warning", failed: "danger" } as const;
const OUTCOMES = ["done", "pending", "failed"] as const;
/** Other keys (a newer API) are shown as they are. */
const TOGGLES = [
  "payme",
  "click",
  "smtp",
  "objectStorage",
  "telegram",
  "auditLog",
  "ipAllowlist",
  "inviteOnly",
] as const;

/**
 * AdminSettings.dc.html — /settings. The settings come from the server's environment, so they are
 * shown and cannot be changed here. The design's table of roles has no data (roles are given on a
 * user's page); the audit log, which the design only mentions as a switch, takes its place.
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { cursor } = await searchParams;
  const [settings, audit, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/settings")),
    load((api) => api.GET("/api/v1/admin/audit", { params: { query: { cursor, limit: 20 } } })),
    getTranslations("settings"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const toggle = ({ key, enabled }: Schemas["Toggle"]) => {
    const known = TOGGLES.find((name) => name === key);
    return (
      <PanelRow key={key}>
        <span>{known ? t(`toggles.${known}`) : key}</span>
        <Badge tone={enabled ? "green" : "muted"}>{t(enabled ? "on" : "off")}</Badge>
      </PanelRow>
    );
  };

  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <Panel id="settings-general" title={t("general")}>
        <Facts
          rows={[
            { label: t("fields.name"), value: settings.name },
            { label: t("fields.supportEmail"), value: settings.supportEmail },
          ]}
        />
      </Panel>
      <div className="flex flex-wrap gap-[18px]">
        <Panel
          id="settings-integrations"
          title={t("integrations")}
          className="box-content min-w-0 flex-[1_1_360px]"
        >
          {settings.integrations.map(toggle)}
        </Panel>
        <Panel
          id="settings-security"
          title={t("security")}
          className="box-content min-w-0 flex-[1_1_360px]"
        >
          {settings.security.map(toggle)}
        </Panel>
      </div>
      {audit.items.length > 0 ? (
        <DataTable
          caption={t("audit")}
          minWidth={760}
          rows={audit.items}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "action",
              header: t("columns.action"),
              className: `${primaryCell} font-mono`,
            },
            { key: "target", header: t("columns.target"), className: `${bodyCell} font-mono` },
            {
              key: "outcome",
              header: t("columns.outcome"),
              cell: (row) => {
                const known = OUTCOMES.find((name) => name === row.outcome);
                return (
                  <Badge tone={known ? OUTCOME_TONE[known] : "muted"} className={cellBadge}>
                    {known ? t(`outcome.${known}`) : row.outcome}
                  </Badge>
                );
              },
            },
            {
              key: "at",
              header: t("columns.at"),
              className: bodyCell,
              cell: (row) => f.dateTime(row.at),
            },
          ]}
        />
      ) : null}
      <Pager path={routes.settings} cursor={cursor} next={audit.nextCursor} />
    </>
  );
}

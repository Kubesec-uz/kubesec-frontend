import { AdminPageHeader, Badge, Button, DataTable, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Panel, PanelRow } from "@/components/panel";
import { labPools, poolTone } from "@/lib/mock/labs";
import { eventTone, overviewStats, recentEvents, signupBars } from "@/lib/mock/overview";
import { missingTarget } from "@/lib/mock/targets";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { outlineButton } from "@/lib/buttons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("overview");
  return { title: t("title") };
}

/** AdminOverview.dc.html — /. "Hisobot yuklab olish" is `#` until reports exist. */
export default async function OverviewPage() {
  const t = await getTranslations("overview");
  const tp = await getTranslations("pools");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild {...outlineButton}>
            <a href={missingTarget}>{t("report")}</a>
          </Button>
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {overviewStats.map((s) => (
          <StatTile
            key={s.key}
            label={t(`stats.${s.key}`)}
            value={s.value}
            delta={s.delta ? t("delta") : undefined}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <Panel id="signups" title={t("signups")} className="box-content min-w-0 flex-[999_1_480px]">
          <div
            role="img"
            aria-labelledby="signups signups-note"
            className="flex h-[180px] items-end gap-2.5"
          >
            {signupBars.map((height, i) => (
              <span
                key={i}
                className="bg-gradient-chart-bar flex-1 rounded-t-xs"
                style={{ height }}
              />
            ))}
          </div>
          <span id="signups-note" className="text-12 text-subtle">
            {t("chartNote")}
          </span>
        </Panel>
        <Panel id="clusters" title={t("clusters")} className="box-content min-w-0 flex-[1_1_300px]">
          {labPools.map((pool) => (
            <PanelRow key={pool.name}>
              <span className="font-mono">{pool.name}</span>
              <Badge tone={poolTone[pool.status]}>{tp(pool.status)}</Badge>
            </PanelRow>
          ))}
        </Panel>
      </div>
      <DataTable
        caption={t("events")}
        minWidth={600}
        rows={recentEvents}
        rowKey={(row) => row.text}
        columns={[
          { key: "text", header: t("columns.event"), className: primaryCell },
          {
            key: "type",
            header: t("columns.type"),
            cell: (row) => (
              <Badge tone={eventTone[row.type]} className={cellBadge}>
                {t(`eventTypes.${row.type}`)}
              </Badge>
            ),
          },
          { key: "time", header: t("columns.time"), className: bodyCell },
        ]}
      />
    </>
  );
}

import { AdminPageHeader, Button, DataTable, Field, Input, Switch } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Panel, PanelRow } from "@/components/panel";
import { integrations, platformSettings, roles, securityOptions } from "@/lib/mock/settings";
import { bodyCell, primaryCell } from "@/lib/table";

/** No API yet: "Saqlash" posts to a no-op action (agreed). */
async function saveSettings() {
  "use server";
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

/**
 * AdminSettings.dc.html — /settings. The fields and switches belong to one form that "Saqlash"
 * submits. The role row menus ("•••") have no actions in the design and stay inactive.
 */
export default async function SettingsPage() {
  const t = await getTranslations("settings");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button type="submit" form="settings-form">
            {t("save")}
          </Button>
        }
      />
      <form id="settings-form" action={saveSettings} className="contents">
        <Panel id="settings-general" title={t("general")}>
          <div className="flex flex-wrap gap-3.5">
            <Field label={t("fields.name")} className="flex-[1_1_220px]">
              <Input size="md" name="name" defaultValue={platformSettings.name} />
            </Field>
            <Field label={t("fields.supportEmail")} className="flex-[1_1_220px]">
              <Input size="md" name="supportEmail" defaultValue={platformSettings.supportEmail} />
            </Field>
          </div>
        </Panel>
        <DataTable
          caption={t("roles")}
          minWidth={600}
          rows={roles}
          rowKey={(row) => row.name}
          columns={[
            { key: "name", header: t("columns.role"), className: primaryCell },
            { key: "permissions", header: t("columns.permissions"), className: bodyCell },
            { key: "members", header: t("columns.members"), className: bodyCell },
            {
              key: "actions",
              header: t("columns.actions"),
              hideHeader: true,
              cell: (row) => (
                <button
                  type="button"
                  aria-disabled="true"
                  aria-label={t("actionsFor", { role: row.name })}
                  className="touch-target text-body cursor-default"
                >
                  •••
                </button>
              ),
            },
          ]}
        />
        <div className="flex flex-wrap gap-[18px]">
          <Panel
            id="settings-integrations"
            title={t("integrations")}
            className="box-content min-w-0 flex-[1_1_360px]"
          >
            {integrations.map((item) => (
              <ToggleRow key={item.key} name={item.key} label={item.label} on={item.enabled} />
            ))}
          </Panel>
          <Panel
            id="settings-security"
            title={t("security")}
            className="box-content min-w-0 flex-[1_1_360px]"
          >
            {securityOptions.map((item) => (
              <ToggleRow key={item.key} name={item.key} label={item.label} on={item.enabled} />
            ))}
          </Panel>
        </div>
      </form>
    </>
  );
}

function ToggleRow({ name, label, on }: { name: string; label: string; on: boolean }) {
  const id = `setting-${name}`;
  return (
    <PanelRow>
      <span id={id}>{label}</span>
      <Switch name={name} defaultChecked={on} aria-labelledby={id} />
    </PanelRow>
  );
}

import { AdminPageHeader, Badge } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { contentLang } from "@/components/content";
import { TemplateEditor } from "@/components/labs/template-editor";
import { TemplateStatusActions, TestRun } from "@/components/labs/template-status";
import { Panel, PanelRow } from "@/components/panel";
import { loadLabTemplate } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { templateStatusTone } from "@/lib/tones";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ version?: string | string[] }>;
};

/** `?version=N`: a positive whole number, else the not-found page (never a 400 from the API). */
function versionParam(raw: string | string[] | undefined): number | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string" || !/^[1-9]\d{0,5}$/.test(raw)) notFound();
  return Number(raw);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const template = await loadLabTemplate(
    (await params).id,
    versionParam((await searchParams).version),
  );
  return { title: `${template.id} · v${template.version}` };
}

/**
 * /labs/templates/[id]: the YAML of a version (saving makes the next version), the version
 * history, the status moves of the contract and a test run (AdminLabTemplateNew.dc.html's
 * "Sinov" and "Shablon versiyasi").
 */
export default async function LabTemplatePage({ params, searchParams }: Props) {
  const template = await loadLabTemplate(
    (await params).id,
    versionParam((await searchParams).version),
  );
  const [t, tl, locale] = await Promise.all([
    getTranslations("labTemplate"),
    getTranslations("labs"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("breadcrumb", { id: template.id })}
        actions={
          <Badge tone={templateStatusTone[template.status]}>
            {`v${template.version} · ${tl(`status.${template.status}`)}`}
          </Badge>
        }
      />
      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel
          id="template-source"
          title={t("source")}
          className="box-content min-w-0 flex-[999_1_560px]"
        >
          <span className="text-14 text-muted">{t("version", { n: template.version })}</span>
          {/* A new key per version: the editor starts from that version's YAML. */}
          <TemplateEditor
            key={`${template.id}-${template.version}`}
            templateId={template.id}
            source={template.source}
            lang={contentLang(template)}
          />
        </Panel>
        <div className="box-content flex min-w-0 flex-[1_1_300px] flex-col gap-[18px]">
          <Panel id="template-status" title={t("statusTitle")}>
            <TemplateStatusActions template={template} />
          </Panel>
          <Panel id="template-test" title={t("test.title")}>
            <TestRun template={template} />
          </Panel>
          <Panel id="template-versions" title={t("versions")}>
            <ul className="m-0 flex list-none flex-col p-0">
              {template.versions.map((item) => (
                <li key={item.version}>
                  <PanelRow>
                    {item.version === template.version ? (
                      <span className="text-fg font-mono font-semibold">
                        {t("versionName", { n: item.version })} · {t("current")}
                      </span>
                    ) : (
                      <Link
                        href={routes.labTemplate(template.id, item.version)}
                        aria-label={t("openVersion", { n: item.version })}
                        className="text-accent hover:text-accent-hover flex min-h-11 items-center font-mono"
                      >
                        {t("versionName", { n: item.version })}
                      </Link>
                    )}
                    <span className="text-13 text-muted flex items-center gap-2">
                      {f.dateTime(item.createdAt)}
                      <Badge tone={templateStatusTone[item.status]}>
                        {tl(`status.${item.status}`)}
                      </Badge>
                    </span>
                  </PanelRow>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

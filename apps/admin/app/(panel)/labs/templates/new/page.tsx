import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { TemplateEditor } from "@/components/labs/template-editor";
import { Panel } from "@/components/panel";
import { STARTER_TEMPLATE } from "@/lib/lab-template";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("labTemplate");
  return { title: t("newTitle") };
}

/** AdminLabTemplateNew.dc.html — /labs/templates/new: the YAML of a new template. */
export default async function NewLabTemplatePage() {
  const t = await getTranslations("labTemplate");
  return (
    <>
      <AdminPageHeader title={t("newTitle")} subtitle={t("breadcrumbNew")} />
      <Panel id="template-source" title={t("source")}>
        <TemplateEditor source={STARTER_TEMPLATE} />
      </Panel>
    </>
  );
}

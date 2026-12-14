import { AdminPageHeader, Badge, Button, DataTable } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArticleEditor } from "@/components/content/article-editor";
import { Panel } from "@/components/panel";
import { adminArticles, articleStatusTone } from "@/lib/mock/content";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";

/** No API yet: both editor buttons post to no-op actions (agreed). */
async function saveDraft() {
  "use server";
}
async function publish() {
  "use server";
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("content");
  return { title: t("title") };
}

/**
 * AdminContent.dc.html — /content. "+ Yangi maqola" jumps to the editor below. The editor's
 * fields take their own height (the design's title field grows to 220px).
 */
export default async function ContentPage() {
  const t = await getTranslations("content");
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild>
            <a href="#editor">{t("add")}</a>
          </Button>
        }
      />
      <DataTable
        caption={t("title")}
        minWidth={760}
        rows={adminArticles}
        rowKey={(row) => row.title}
        columns={[
          { key: "title", header: t("columns.title"), className: primaryCell },
          { key: "tag", header: t("columns.tag"), className: bodyCell },
          { key: "author", header: t("columns.author"), className: bodyCell },
          {
            key: "status",
            header: t("columns.status"),
            cell: (row) => (
              <Badge tone={articleStatusTone[row.status]} className={cellBadge}>
                {t(`status.${row.status}`)}
              </Badge>
            ),
          },
          { key: "views", header: t("columns.views"), className: bodyCell },
          { key: "date", header: t("columns.date"), className: bodyCell },
        ]}
      />
      <Panel id="editor" title={t("editor.heading")} className="scroll-mt-20">
        <ArticleEditor saveDraft={saveDraft} publish={publish} />
      </Panel>
    </>
  );
}

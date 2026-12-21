import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Content, contentLang } from "@/components/content";
import { EmptyAction } from "@/components/empty-action";
import { ArticleEditor } from "@/components/content/article-editor";
import { Panel } from "@/components/panel";
import { getAdmin } from "@/lib/admin";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { articleStatusTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("content");
  return { title: t("title") };
}

/**
 * AdminContent.dc.html — /content. The editor below the list writes a new article; `?edit=<id>`
 * opens an article of the list in it.
 */
export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const [articles, editing, admin, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/articles")),
    edit
      ? load((api) => api.GET("/api/v1/admin/articles/{id}", { params: { path: { id: edit } } }))
      : null,
    getAdmin(),
    getTranslations("content"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const { publishedAt, status } = editing?.article ?? {};
  // A draft keeps its date when it has been public; the date of a scheduled one is still ahead.
  const slugFixed = status !== "scheduled" && !!publishedAt;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button asChild>
            <Link href={`${routes.content}#editor`}>{t("add")}</Link>
          </Button>
        }
      />
      {articles.length ? (
        <DataTable
          caption={t("title")}
          minWidth={760}
          rows={articles}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: t("columns.title"),
              className: primaryCell,
              cell: (row) => (
                <Link
                  href={routes.article(row.id)}
                  lang={contentLang(row)}
                  className="text-fg hover:text-accent-hover"
                >
                  {row.title}
                </Link>
              ),
            },
            {
              key: "tag",
              header: t("columns.tag"),
              className: bodyCell,
              cell: (row) => t(`tag.${row.tag}`),
            },
            {
              key: "author",
              header: t("columns.author"),
              className: bodyCell,
              cell: (row) => <Content of={row}>{row.authorName}</Content>,
            },
            {
              key: "status",
              header: t("columns.status"),
              cell: (row) => (
                <Badge tone={articleStatusTone[row.status]} className={cellBadge}>
                  {t(`status.${row.status}`)}
                </Badge>
              ),
            },
            {
              // Not counted yet: the API sends null.
              key: "views",
              header: t("columns.views"),
              className: bodyCell,
              cell: (row) => (typeof row.views === "number" ? f.number(row.views) : "—"),
            },
            {
              key: "date",
              header: t("columns.date"),
              className: bodyCell,
              cell: (row) => (row.publishedAt ? f.date(row.publishedAt) : "—"),
            },
          ]}
        />
      ) : (
        <EmptyState
          title={t("empty")}
          action={
            <EmptyAction
              filtered={false}
              listHref={routes.content}
              add={{ href: `${routes.content}#editor`, label: t("add") }}
            />
          }
        />
      )}
      <Panel
        id="editor"
        title={editing ? t("editor.editing", { title: editing.article.title }) : t("editor.new")}
        className="scroll-mt-20"
      >
        <ArticleEditor
          key={editing?.article.id ?? "new"}
          article={editing}
          slugFixed={slugFixed}
          author={admin.name ?? ""}
        />
      </Panel>
    </>
  );
}

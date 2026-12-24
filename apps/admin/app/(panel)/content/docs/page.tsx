import { AdminPageHeader } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DocsTree } from "@/components/content/docs/docs-tree";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contentEditor");
  return { title: t("docs.title") };
}

/**
 * /content/docs — not designed (step 21): the docs tree of sections and pages, up to four
 * levels, with every page's state per language. Sections are named and nodes are added, moved,
 * put in order and deleted here; a page's text is written in its own editor.
 */
export default async function DocsPage() {
  const [tree, t] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/content/docs")),
    getTranslations("contentEditor"),
  ]);
  return (
    <>
      <AdminPageHeader title={t("docs.title")} subtitle={t("docs.subtitle")} />
      <DocsTree tree={tree} />
    </>
  );
}

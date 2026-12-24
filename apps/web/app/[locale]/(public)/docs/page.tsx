import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DocsSearch, DocTree } from "@/components/docs/docs-sidebar";
import { PageGlow } from "@/components/page-glow";
import { getDocsTree } from "@/lib/docs";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("docs");
  return { title: t("root"), description: t("homeLead") };
}

/**
 * /docs: the docs home (no board; it follows the Docs board's parts). The search field, then
 * every first-level section as a card with its tree; pages that stand at the root come first.
 */
export default async function DocsHome() {
  const [tree, t] = await Promise.all([getDocsTree(), getTranslations("docs")]);
  const rootPages = tree.filter((node) => node.kind === "page");
  const sections = tree.filter((node) => node.kind === "section" && node.children.length > 0);

  return (
    <>
      <PageGlow />
      <main className="mx-auto box-content flex max-w-[1180px] flex-col gap-8 px-6 pt-12 pb-20">
        <div className="flex max-w-[680px] flex-col gap-4">
          <h1 className="font-heading text-40 text-fg m-0 leading-[1.15] font-bold">{t("root")}</h1>
          <p className="text-18 text-subtle m-0 leading-[1.6]">{t("homeLead")}</p>
          <DocsSearch className="max-w-[420px]" />
        </div>
        {rootPages.length + sections.length === 0 ? (
          <p className="text-16 text-subtle m-0">{t("empty")}</p>
        ) : (
          <div
            data-i18n-skip=""
            className="grid grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] items-start gap-5"
          >
            {rootPages.length > 0 ? (
              <div className="rounded-card border-line bg-card border p-4">
                <DocTree nodes={rootPages} depth={1} />
              </div>
            ) : null}
            {sections.map((section) => (
              <section
                key={section.id}
                aria-labelledby={`docs-section-${section.id}`}
                className="rounded-card border-line bg-card flex flex-col gap-2 border p-4"
              >
                <h2
                  id={`docs-section-${section.id}`}
                  className="font-heading text-19 text-fg m-0 px-2.5 pt-1 font-semibold wrap-anywhere"
                >
                  {section.title}
                </h2>
                <DocTree nodes={section.children} depth={1} />
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

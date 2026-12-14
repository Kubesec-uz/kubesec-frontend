import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArticleBrowser } from "@/components/articles/article-browser";
import { PageGlow } from "@/components/page-glow";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("articles");
  return { title: t("title") };
}

/** Articles.dc.html */
export default async function ArticlesPage() {
  const t = await getTranslations("articles");
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex flex-col gap-8 px-6 pt-14 pb-24">
        <ArticleBrowser
          heading={
            <div className="flex flex-col gap-3">
              <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
              <h1 className="font-heading text-48 text-fg m-0 font-bold">{t("title")}</h1>
            </div>
          }
        />
      </main>
    </>
  );
}

import { Breadcrumb, ReadingProgress } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Comments, commentsCursor, type CommentsSearch } from "@/components/comments";
import { DocBlocks } from "@/components/doc-blocks";
import { PageGlow } from "@/components/page-glow";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { slugParam } from "@/lib/params";
import { docHref } from "@/lib/routes";

type Params = { params: Promise<{ slug: string[] }> };

const getPage = cache((group: string, slug: string) =>
  load((api) => api.GET("/api/v1/docs/{group}/{slug}", { params: { path: { group, slug } } })),
);

async function pageOf(params: Params["params"]) {
  const [group, slug, ...rest] = (await params).slug;
  if (!group || !slug || rest.length > 0) notFound();
  return getPage(slugParam(group), slugParam(slug));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = await pageOf(params);
  return { title: page.title, description: page.lead };
}

/** Docs.dc.html: sidebar, article, "on this page". */
export default async function DocPage({
  params,
  searchParams,
}: Params & { searchParams: CommentsSearch }) {
  const [page, groups, cursor] = await Promise.all([
    pageOf(params),
    load((api) => api.GET("/api/v1/docs")),
    commentsCursor(searchParams),
  ]);
  const t = await getTranslations("docs");
  const tc = await getTranslations("common");
  const { prev, next } = page;
  const groupTitle = groups.find((group) => group.slug === page.group)?.title ?? page.group;
  const lang = contentLang(page);
  const headings = page.blocks.flatMap((block) => (block.type === "h2" ? [block] : []));

  return (
    <>
      <PageGlow />
      <div className="mx-auto flex max-w-[1280px] flex-wrap">
        <DocsSidebar groups={groups} group={page.group} slug={page.slug} />

        <main className="text-16 text-body box-content flex max-w-[760px] min-w-0 flex-[999_1_560px] flex-col gap-5 px-12 pt-9 pb-20 leading-[1.75]">
          <ReadingProgress />
          <Breadcrumb
            separator="slash"
            label={tc("breadcrumb")}
            items={[
              { label: t("root") },
              { label: <span lang={lang}>{groupTitle}</span> },
              { label: <span lang={lang}>{page.title}</span> },
            ]}
          />
          <h1 lang={lang} className="font-heading text-40 text-fg m-0 leading-[1.15] font-bold">
            {page.title}
          </h1>
          <p lang={lang} className="text-18 text-subtle m-0">
            {page.lead}
          </p>

          <DocBlocks blocks={page.blocks} lang={lang} />

          <div className="border-line flex flex-wrap justify-between gap-3 border-t pt-3">
            {prev ? (
              <Link
                href={docHref(prev.group, prev.slug)}
                rel="prev"
                className="border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg rounded-md border px-[18px] py-3.5"
              >
                ← <span lang={lang}>{prev.label}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={docHref(next.group, next.slug)}
                rel="next"
                className="border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg rounded-md border px-[18px] py-3.5"
              >
                <span lang={lang}>{next.label}</span> →
              </Link>
            ) : null}
          </div>

          <section aria-labelledby="comments" className="flex flex-col gap-3.5 pt-3">
            <Comments
              target={`doc:${page.group}/${page.slug}`}
              path={docHref(page.group, page.slug)}
              placeholder={t("commentPlaceholder")}
              tone="card"
              cursor={cursor}
            />
          </section>
        </main>

        <div className="box-content flex max-w-[240px] min-w-0 flex-[1_1_200px] flex-col px-5 py-9">
          <nav aria-labelledby="toc" className="text-14 flex flex-col gap-2.5">
            <span id="toc" className="text-12 text-subtle font-mono font-semibold uppercase">
              {t("toc")}
            </span>
            {headings.map((heading, i) => (
              <a
                key={heading.id}
                href={`#${heading.id}`}
                lang={lang}
                className={i === 0 ? "text-accent" : "text-subtle hover:text-body"}
              >
                {heading.text}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}

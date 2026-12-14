import { Breadcrumb, Button, Field, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { PageGlow } from "@/components/page-glow";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import {
  docGroups,
  docHref,
  docPages,
  getDocNeighbours,
  getDocPage,
  type Inline,
} from "@/lib/mock/docs";

type Params = { params: Promise<{ slug: string[] }> };

async function load(params: Params["params"]) {
  const { slug } = await params;
  if (slug.length !== 2) return undefined;
  return getDocPage(slug[0]!, slug[1]!);
}

export function generateStaticParams() {
  return docPages.map((page) => ({ slug: [page.group, page.slug] }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = await load(params);
  return page ? { title: page.title } : {};
}

/** Comments have no API yet: the form posts to a no-op action. */
async function submitComment() {
  "use server";
}

function InlineText({ content }: { content: Inline[] }) {
  return content.map((part, i) =>
    typeof part === "string" ? (
      <Fragment key={i}>{part}</Fragment>
    ) : "code" in part ? (
      <code key={i} className="text-accent-hover font-mono">
        {part.code}
      </code>
    ) : (
      // Underlined: inside text the link colour alone is not distinguishable enough (WCAG 1.4.1).
      <Link key={i} href={part.href} className="underline underline-offset-2">
        {part.text}
      </Link>
    ),
  );
}

/** Docs.dc.html: sidebar, article, "on this page". */
export default async function DocPage({ params }: Params) {
  const page = await load(params);
  if (!page) notFound();
  const t = await getTranslations("docs");
  const tc = await getTranslations("common");
  const group = docGroups.find((g) => g.slug === page.group)!;
  const { prev, next } = getDocNeighbours(page.group, page.slug);
  const headings = page.blocks.flatMap((block) => (block.type === "h2" ? [block] : []));

  return (
    <>
      <PageGlow />
      <div className="mx-auto flex max-w-[1280px] flex-wrap">
        <DocsSidebar group={page.group} slug={page.slug} />

        <main className="text-16 text-body box-content flex max-w-[760px] min-w-0 flex-[999_1_560px] flex-col gap-5 px-12 pt-9 pb-20 leading-[1.75]">
          <Breadcrumb
            separator="slash"
            label={tc("breadcrumb")}
            items={[{ label: t("root") }, { label: group.title }, { label: page.title }]}
          />
          <h1 className="font-heading text-40 text-fg m-0 leading-[1.15] font-bold">
            {page.title}
          </h1>
          <p className="text-18 text-subtle m-0">{page.lead}</p>

          {page.blocks.map((block, i) => {
            switch (block.type) {
              case "h2":
                return (
                  <h2
                    key={i}
                    id={block.id}
                    className="font-heading text-24 text-fg m-0 mt-4 scroll-mt-6 font-semibold"
                  >
                    {block.text}
                  </h2>
                );
              case "code":
                return (
                  <pre
                    key={i}
                    // Scrollable region: keyboard users need focus to scroll it.
                    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                    tabIndex={0}
                    className="border-line bg-code text-14 text-body m-0 overflow-x-auto rounded-md border p-5 font-mono leading-[1.7]"
                  >
                    {block.text}
                  </pre>
                );
              case "p":
                return (
                  <p key={i} className="m-0">
                    <InlineText content={block.content} />
                  </p>
                );
              case "callout":
                return (
                  <p
                    key={i}
                    className="border-line-accent bg-accent-soft text-15 text-accent-pale-alt m-0 rounded-md border px-[18px] py-4"
                  >
                    <InlineText content={block.content} />
                  </p>
                );
            }
          })}

          <div className="border-line flex flex-wrap justify-between gap-3 border-t pt-3">
            {prev ? (
              <Link
                href={docHref(prev.group, prev.slug)}
                rel="prev"
                className="border-line-strong text-15 text-body-alt hover:border-line-stronger hover:text-fg rounded-md border px-[18px] py-3.5"
              >
                ← {prev.label}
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
                {next.label} →
              </Link>
            ) : null}
          </div>

          <section aria-labelledby="comments" className="flex flex-col gap-3.5 pt-3">
            <h2 id="comments" className="text-20 text-fg m-0 font-semibold">
              {t("commentsTitle")}
            </h2>
            <form action={submitComment} className="flex flex-col gap-3.5">
              <Field label={t("commentLabel")}>
                <Textarea tone="card" name="comment" placeholder={t("commentPlaceholder")} />
              </Field>
              <Button
                type="submit"
                size="md"
                className="text-14 min-h-11 self-start px-[18px] py-0"
              >
                {t("send")}
              </Button>
            </form>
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

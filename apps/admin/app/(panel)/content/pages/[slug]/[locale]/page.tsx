<<<<<<< HEAD
import { BlocksView } from "@kubesec/content-editor";
import { AdminPageHeader, Badge, Button } from "@kubesec/ui";
=======
import { AdminPageHeader, Badge, Button, PageBlocks } from "@kubesec/ui";
import type { PageBlock as RenderedBlock } from "@kubesec/ui/page-blocks";
>>>>>>> 2ee1c17 (web, admin, e2e: the smallest typing fixes after the step 21 API types)
import type { Metadata } from "next";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageEditor } from "@/components/content/pages/page-editor";
import { FilterLinks } from "@/components/filter-links";
import { Panel } from "@/components/panel";
import { isLocale, localeNames, locales, type Locale } from "@/i18n/config";
import { load, loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { isNamedPage, isPageSlug, publicPath } from "@/lib/page-names";
import { isUuid } from "@/lib/params";
import { pageStateTone } from "@/lib/tones";
import { webUrl } from "@/lib/web";

type Props = {
  params: Promise<{ slug: string; locale: string }>;
  searchParams: Promise<{ revision?: string }>;
};

/** The page in one language; an address the API could not parse is the not-found page. */
const loadPage = cache((slug: string, locale: string) => {
  if (!isPageSlug(slug) || !isLocale(locale)) notFound();
  return load((api) =>
    api.GET("/api/v1/admin/pages/{slug}/{locale}", { params: { path: { slug, locale } } }),
  );
});

async function heading(slug: string, locale: Locale) {
  const [t, tl] = await Promise.all([
    getTranslations("pages"),
    getTranslations("translations.languages"),
  ]);
  const page = isNamedPage(slug) ? t(`names.${slug}`) : slug;
  return t("editor.heading", { page, language: tl(locale) });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const detail = await loadPage(slug, locale);
  return { title: await heading(detail.slug, detail.locale) };
}

/** Where the admin app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

/**
 * /content/pages/[slug]/[locale] — not designed (step 20, D-19.57): the editor of one page in one
 * language, with its preview and its publishing history. `?revision=<id>` shows an earlier
 * revision under the history, drawn with the public renderer.
 */
export default async function PageEditorPage({ params, searchParams }: Props) {
  const [{ slug, locale }, { revision: revisionId }] = await Promise.all([params, searchParams]);
  const detail = await loadPage(slug, locale);
  const [t, messages, adminLocale, viewed] = await Promise.all([
    getTranslations("pages"),
    getMessages(),
    getLocale(),
    revisionId && isUuid(revisionId)
      ? loadOptional((api) =>
          api.GET("/api/v1/admin/pages/{slug}/{locale}/revisions/{id}", {
            params: { path: { slug: detail.slug, locale: detail.locale, id: revisionId } },
          }),
        )
      : null,
  ]);
  const f = formatsFor(adminLocale);
  const { draft, published } = detail;
  const state = published ? "published" : draft ? "draft" : "missing";
  const status = published
    ? t(draft ? "editor.status.publishedDraft" : "editor.status.published", {
        number: published.number ?? 0,
      })
    : t(`editor.status.${draft ? "draft" : "missing"}`);
  const path = publicPath(detail.slug);
  const site = published && path ? webUrl(`/${detail.locale}${path}`) : null;

  return (
    <>
      <AdminPageHeader
        title={await heading(detail.slug, detail.locale)}
        subtitle={
          <span className="flex flex-wrap items-center gap-2.5">
            <Badge tone={pageStateTone[state]}>{t(`state.${state}`)}</Badge>
            <span data-testid="page-status">{status}</span>
          </span>
        }
        actions={
          <>
            {site ? (
              <Button asChild {...outlineButton}>
                <a href={site} target="_blank" rel="noreferrer">
                  {t("editor.openSite")}
                </a>
              </Button>
            ) : null}
            <Button asChild {...outlineButton}>
              <Link href={routes.pages}>{t("editor.back")}</Link>
            </Button>
          </>
        }
      />
      <FilterLinks
        label={t("editor.languages")}
        items={locales.map((language) => ({
          key: language,
          // A language's own name, as in the language menu.
          label: localeNames[language],
          href: routes.page(detail.slug, language),
          active: language === detail.locale,
        }))}
      />
      <PageEditor
        // Another page or language is another form.
        key={`${detail.slug}:${detail.locale}`}
        slug={detail.slug}
        locale={detail.locale}
        draft={draft ?? null}
        published={published ?? null}
        revisions={detail.revisions.map((revision) => ({
          id: revision.id,
          number: revision.number,
          state: revision.state,
          publishedAt: f.dateTime(revision.publishedAt),
        }))}
        viewedId={viewed?.id ?? null}
      />
      {viewed ? (
        <Panel
          id="revision"
          title={t("history.viewing", {
            number: viewed.number ?? 0,
            date: viewed.publishedAt ? f.dateTime(viewed.publishedAt) : "—",
          })}
          className="scroll-mt-20"
        >
          <dl className="text-14 text-body m-0 flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-2">
              <dt className="text-muted">{t("editor.pageTitle")}</dt>
              <dd className="m-0" lang={detail.locale}>
                {viewed.title}
              </dd>
            </div>
            {viewed.description ? (
              <div className="flex flex-wrap gap-2">
                <dt className="text-muted">{t("editor.description")}</dt>
                <dd className="m-0" lang={detail.locale}>
                  {viewed.description}
                </dd>
              </div>
            ) : null}
          </dl>
          <div className="border-line-strong bg-base rounded-lg border p-6">
<<<<<<< HEAD
            <BlocksView
              blocks={viewed.blocks}
=======
            <PageBlocks
              blocks={viewed.blocks as RenderedBlock[]}
>>>>>>> 2ee1c17 (web, admin, e2e: the smallest typing fixes after the step 21 API types)
              lang={detail.locale}
              mediaUrl={mediaUrl}
              messages={{ preview: messages.pages.preview }}
              idPrefix="revision-block"
            />
          </div>
          <Button asChild {...outlineButton} className="self-start px-[22px]">
            <Link href={routes.page(detail.slug, detail.locale)}>{t("history.close")}</Link>
          </Button>
        </Panel>
      ) : null}
    </>
  );
}

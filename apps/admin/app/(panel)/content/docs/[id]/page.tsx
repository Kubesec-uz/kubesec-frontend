import { READING_TYPES, type Reference } from "@kubesec/content-editor";
import { AdminPageHeader, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ContentEditor } from "@/components/content/editor/content-editor";
import {
  ContentStatus,
  LanguageTabs,
  loadNames,
  ReviewCompare,
  ViewedRevision,
} from "@/components/content/editor/parts";
import { Panel } from "@/components/panel";
import { load, loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { editedLocale, nodeTitle, sectionPath, stateOf, trailOf } from "@/lib/content";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { isUuid, uuidParam } from "@/lib/params";
import { loadVisualReferences } from "@/lib/visual-references";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string; revision?: string; review?: string }>;
};

/** The page's text in one language; asked for once per request (metadata and page). */
const loadText = cache((id: string, locale: Locale) =>
  load((api) =>
    api.GET("/api/v1/admin/content/{kind}/{id}/{locale}", {
      params: { path: { kind: "docs", id: uuidParam(id), locale } },
    }),
  ),
);
const loadTree = cache(() => load((api) => api.GET("/api/v1/admin/content/docs")));

/** A docs page is edited without a quiz block: a quiz belongs to a course, a docs page to none. */
const DOC_TYPES = READING_TYPES.filter((type) => type !== "quiz");

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, { lang }, t] = await Promise.all([
    params,
    searchParams,
    getTranslations("contentEditor"),
  ]);
  const text = await loadText(id, editedLocale(lang));
  return { title: text.working?.title ?? text.published?.title ?? t("docs.untitled") };
}

/**
 * /content/docs/[id]?lang= — not designed (step 21): a docs page in one language, with the same
 * editor as a lesson's text, its slug in that language and the address the slug makes.
 */
export default async function DocsPageEditor({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const locale = editedLocale(query.lang);
  const tree = await loadTree();
  const trail = trailOf(tree, uuidParam(id));
  const node = trail?.at(-1);
  if (!trail || !node || node.kind !== "page" || !node.locales) notFound();
  const sections = trail.slice(0, -1);
  const [text, uzbek, templates, lectures, viewed, t, adminLocale] = await Promise.all([
    loadText(id, locale),
    // A language without a slug of its own uses the Uzbek one (backend D-243).
    locale === "uz" ? null : loadText(id, "uz"),
    loadOptional((api) => api.GET("/api/v1/admin/labs/templates")),
    loadOptional((api) => api.GET("/api/v1/admin/live")),
    query.revision && isUuid(query.revision)
      ? loadOptional((api) =>
          api.GET("/api/v1/admin/content/{kind}/{id}/{locale}/revisions/{rev}", {
            params: { path: { kind: "docs", id, locale, rev: query.revision ?? "" } },
          }),
        )
      : null,
    getTranslations("contentEditor"),
    getLocale(),
  ]);
  const f = formatsFor(adminLocale);
  const visuals = await loadVisualReferences();
  const working = text.working ?? null;
  const published = text.published ?? null;
  const names = await loadNames([
    working?.updatedBy,
    working?.createdBy,
    working?.submittedBy,
    published?.publishedBy,
    ...text.revisions.map((revision) => revision.publishedBy),
  ]);
  const labs: Reference[] = (templates ?? []).map((template) => ({
    id: template.id,
    title: `${template.title} (${template.id})`,
  }));
  const recordings: Reference[] = (lectures ?? [])
    .filter((lecture) => lecture.recordingUrl)
    .map((lecture) => ({
      id: lecture.id,
      title: `${lecture.title} · ${f.date(lecture.startsAt)}`,
    }));
  const reviewing = working?.state === "submitted" && query.review === "1";
  const title = working?.title ?? published?.title ?? nodeTitle(node, locale);

  return (
    <>
      <AdminPageHeader
        title={title ? <span lang={locale}>{title}</span> : t("docs.untitled")}
        subtitle={
          <Link href={routes.docs} className="text-muted hover:text-fg">
            ← {t("docs.title")}
          </Link>
        }
        actions={
          <Button asChild {...outlineButton}>
            <Link href={routes.review}>{t("toReview")}</Link>
          </Button>
        }
      />
      <LanguageTabs
        current={locale}
        states={node.locales}
        href={(language) => routes.docsPage(id, language)}
      />
      {reviewing && working ? (
        <ReviewCompare working={working} published={published} locale={locale} names={names} />
      ) : null}
      <ContentEditor
        // Another page or language is another form.
        key={`${id}:${locale}`}
        kind="docs"
        id={id}
        locale={locale}
        working={working}
        published={published}
        revisions={text.revisions.map((revision) => ({
          id: revision.id,
          number: revision.number,
          state: revision.state,
          publishedAt: f.dateTime(revision.publishedAt),
          publishedBy: revision.publishedBy ? (names.get(revision.publishedBy) ?? null) : null,
        }))}
        viewedId={viewed?.id ?? null}
        hrefs={{
          self: routes.docsPage(id, locale),
          revision: routes.docsPageRevision(id, locale, "{id}"),
          export: routes.contentExport("docs", id, locale),
        }}
        types={DOC_TYPES}
        references={{ quizzes: [], labs, lectures: recordings, visuals }}
        blocksOptional={false}
        docs={{
          sectionPath: sectionPath(sections, locale),
          uzbekSlug: (uzbek?.published ?? uzbek?.working)?.slug ?? null,
        }}
        aside={
          <>
            <ContentStatus
              state={stateOf(text)}
              working={working}
              published={published}
              names={names}
            />
            <Panel id="doc-place" title={t("docs.place")}>
              <ol className="text-14 text-body m-0 flex list-none flex-col gap-1 p-0">
                {sections.length === 0 ? (
                  <li className="text-muted">{t("docs.topLevel")}</li>
                ) : (
                  sections.map((section, depth) => (
                    <li key={section.id} style={{ paddingInlineStart: depth * 14 }}>
                      {nodeTitle(section, adminLocale) ?? t("docs.unnamed")}
                    </li>
                  ))
                )}
              </ol>
              {node.path ? (
                <p className="text-13 text-muted m-0">
                  {t("docs.currentPath")}{" "}
                  <span className="text-body font-mono wrap-anywhere">/uz/docs/{node.path}</span>
                </p>
              ) : null}
              <Link
                href={routes.docs}
                className="text-accent hover:text-accent-hover touch-target text-14 self-start underline underline-offset-2"
              >
                {t("docs.toTree")}
              </Link>
            </Panel>
          </>
        }
      />
      {viewed ? (
        <ViewedRevision revision={viewed} locale={locale} closeHref={routes.docsPage(id, locale)} />
      ) : null}
    </>
  );
}

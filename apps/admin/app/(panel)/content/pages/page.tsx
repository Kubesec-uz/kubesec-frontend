import type { Schemas } from "@kubesec/api-client";
import { AdminPageHeader, Badge, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { localeNames, locales } from "@/i18n/config";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { isNamedPage } from "@/lib/page-names";
import { primaryCell } from "@/lib/table";
import { pageStateTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages");
  return { title: t("title") };
}

/**
 * /content/pages — not designed (step 20, D-19.57): the editable pages of the public site with
 * their state in each language. A language nothing is written in is shown as "missing", so a
 * page that readers get in Uzbek only is visible at a glance.
 */
export default async function PagesPage() {
  const [pages, t, tl, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/pages")),
    getTranslations("pages"),
    getTranslations("translations.languages"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  /** The page's name in the admin's language; a page without one is shown by its slug. */
  const name = (slug: string) => (isNamedPage(slug) ? t(`names.${slug}`) : slug);

  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      {pages.length ? (
        <DataTable
          caption={t("list.table")}
          minWidth={860}
          rows={pages}
          rowKey={(row) => row.slug}
          columns={[
            {
              key: "page",
              header: t("list.page"),
              className: primaryCell,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  {name(row.slug)}
                  <span className="text-13 text-subtle font-mono font-normal">/{row.slug}</span>
                </span>
              ),
            },
            ...locales.map((language) => ({
              key: language,
              header: <span lang={language}>{localeNames[language]}</span>,
              cell: (row: Schemas["PageSummary"]) => {
                const summary = row.locales[language];
                return (
                  <span className="flex flex-col items-start gap-1.5" data-language={language}>
                    <Badge tone={pageStateTone[summary.state]}>{t(`state.${summary.state}`)}</Badge>
                    {summary.state === "published" && summary.hasDraft ? (
                      <span className="text-13 text-warning">{t("list.unpublished")}</span>
                    ) : null}
                    {summary.publishedAt && summary.publishedNumber ? (
                      <span className="text-13 text-subtle">
                        {t("list.published", {
                          number: summary.publishedNumber,
                          date: f.date(summary.publishedAt),
                        })}
                      </span>
                    ) : null}
                    <Link
                      href={routes.page(row.slug, language)}
                      aria-label={t("list.editName", {
                        page: name(row.slug),
                        language: tl(language),
                      })}
                      className="text-accent hover:text-accent-hover touch-target text-14 underline underline-offset-2"
                    >
                      {t("list.edit")}
                    </Link>
                  </span>
                );
              },
            })),
          ]}
        />
      ) : (
        <EmptyState title={t("list.empty")} />
      )}
    </>
  );
}

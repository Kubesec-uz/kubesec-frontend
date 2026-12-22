import { AdminPageHeader, DataTable, EmptyState, ProgressBar } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { localeNames, locales, type Locale } from "@/i18n/config";
import { CATALOGUE_SOURCES } from "@/i18n/catalogue-sources";
import generated from "@/i18n/generated/catalogues.json";
import { isContentKind } from "@/lib/content-kinds";
import { formatsFor, type Formats } from "@/lib/format";
import { bodyCell, primaryCell } from "@/lib/table";
import {
  loadTranslationSummary,
  type TranslationCounts,
  type TranslationSummary,
} from "@/lib/translations";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("translations");
  return { title: t("title") };
}

/** The languages content is translated into; Uzbek is the source every item has. */
const TARGETS = ["ru", "en"] as const;

/** The build's counts (scripts/catalogue-stats.ts), in the order of the sources. */
const catalogues = CATALOGUE_SOURCES.flatMap(({ id }) =>
  generated.catalogues.filter((item) => item.id === id).map((item) => ({ ...item, id })),
);

/**
 * /translations — not designed (step 19, D-19.25): read-only. How complete each interface
 * catalogue is in each language, counted when the admin is built; below, the content
 * translations, counted by the API.
 */
export default async function TranslationsPage() {
  const [t, locale, summary] = await Promise.all([
    getTranslations("translations"),
    getLocale(),
    loadTranslationSummary(),
  ]);
  const f = formatsFor(locale);
  return (
    <>
      <AdminPageHeader title={t("title")} subtitle={t("subtitle")} />
      <Section id="ui-catalogues" title={t("ui.title")} text={t("ui.text")}>
        <DataTable
          caption={t("ui.table")}
          minWidth={760}
          rows={catalogues}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "catalogue",
              header: t("ui.catalogue"),
              className: primaryCell,
              cell: (row) => t(`catalogues.${row.id}`),
            },
            ...locales.map((language) => ({
              key: language,
              header: <LanguageName locale={language} />,
              cell: (row: (typeof catalogues)[number]) => (
                <Share
                  part={row.present[language]}
                  total={row.total}
                  label={t("ui.progress", {
                    catalogue: t(`catalogues.${row.id}`),
                    language: t(`languages.${language}`),
                  })}
                  f={f}
                >
                  {t("ui.keys", { present: row.present[language], total: row.total })}
                </Share>
              ),
            })),
          ]}
        />
      </Section>
      <Section id="content-translations" title={t("content.title")} text={t("content.text")}>
        <ContentCounters summary={summary} f={f} />
      </Section>
    </>
  );
}

async function ContentCounters({ summary, f }: { summary: TranslationSummary | null; f: Formats }) {
  const t = await getTranslations("translations");
  if (!summary) return <EmptyState title={t("content.unavailable")} />;
  if (!summary.items.length) return <EmptyState title={t("content.empty")} />;
  const kindName = (kind: string) => (isContentKind(kind) ? t(`kinds.${kind}`) : kind);
  return (
    <DataTable
      caption={t("content.table")}
      minWidth={760}
      rows={summary.items}
      rowKey={(row) => row.kind}
      columns={[
        {
          key: "kind",
          header: t("content.kind"),
          className: primaryCell,
          cell: (row) => (isContentKind(row.kind) ? kindName(row.kind) : <code>{row.kind}</code>),
        },
        {
          key: "total",
          header: t("content.total"),
          className: `${bodyCell} tabular-nums`,
          cell: (row) => f.number(row.total),
        },
        ...TARGETS.map((language) => ({
          key: language,
          header: <LanguageName locale={language} />,
          cell: (row: TranslationSummary["items"][number]) => {
            const counts: TranslationCounts | undefined = row.locales[language];
            if (!counts) return "—";
            return (
              <Share
                part={counts.reviewed}
                total={row.total}
                label={t("content.progress", {
                  kind: kindName(row.kind),
                  language: t(`languages.${language}`),
                })}
                f={f}
                detail={t("content.rest", { draft: counts.draft, missing: counts.missing })}
              >
                {t("content.reviewed", { reviewed: counts.reviewed, total: row.total })}
              </Share>
            );
          },
        })),
      ]}
    />
  );
}

/** A heading and what the numbers mean, then the table (the Panel heading's type, no card). */
function Section({
  id,
  title,
  text,
  children,
}: {
  id: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="font-heading text-18 text-fg m-0 font-bold">
          {title}
        </h2>
        <p className="text-14 text-muted m-0 max-w-[720px]">{text}</p>
      </div>
      {children}
    </section>
  );
}

/** A language's own name, marked with its language (WCAG 3.1.2). */
function LanguageName({ locale }: { locale: Locale }) {
  return <span lang={locale}>{localeNames[locale]}</span>;
}

/** "640 / 674" with its share and a bar: green when nothing is missing. */
function Share({
  part,
  total,
  label,
  f,
  detail,
  children,
}: {
  part: number;
  total: number;
  label: string;
  f: Formats;
  detail?: string;
  children: ReactNode;
}) {
  const share = total ? part / total : 1;
  return (
    <div className="flex min-w-[150px] flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-fg tabular-nums">{children}</span>
        <span className="text-13 text-muted tabular-nums">{f.percent(share)}</span>
      </span>
      <ProgressBar
        value={share * 100}
        label={label}
        size="sm"
        fill={share >= 1 ? "success" : "accent"}
        roundedFill
      />
      {detail ? <span className="text-13 text-muted tabular-nums">{detail}</span> : null}
    </div>
  );
}

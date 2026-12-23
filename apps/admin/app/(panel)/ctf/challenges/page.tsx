import { AdminPageHeader, Badge, Button, DataTable, EmptyState } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { CtfNav } from "@/components/ctf/ctf-nav";
import { localeNames, locales } from "@/i18n/config";
import { load } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { missingLanguages } from "@/lib/ctf";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { challengeDifficultyTone, challengeStatusTone } from "@/lib/tones";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ctf");
  return { title: t("challenges.title") };
}

/**
 * /ctf/challenges — not designed (step 20, D-19.60): every CTF challenge with its status, whether
 * its flag is set (never the flag), and the languages it has no text in.
 */
export default async function CtfChallengesPage() {
  const [challenges, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/ctf/challenges")),
    getTranslations("ctf"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  return (
    <>
      <AdminPageHeader
        title={t("challenges.title")}
        subtitle={t("challenges.subtitle")}
        actions={
          <>
            <Button asChild {...outlineButton}>
              <Link href={routes.importCtfChallenge}>{t("challenges.import")}</Link>
            </Button>
            <Button asChild>
              <Link href={routes.newCtfChallenge}>{t("challenges.add")}</Link>
            </Button>
          </>
        }
      />
      <CtfNav active="challenges" />
      {challenges.length ? (
        <DataTable
          caption={t("challenges.table")}
          minWidth={980}
          rows={challenges}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: t("challenges.cols.title"),
              className: primaryCell,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  <Link
                    href={routes.ctfChallenge(row.id)}
                    lang="uz"
                    className="text-fg hover:text-accent-hover"
                  >
                    {row.title}
                  </Link>
                  <span className="text-13 text-subtle font-mono font-normal">{row.slug}</span>
                </span>
              ),
            },
            {
              key: "category",
              header: t("challenges.cols.category"),
              className: bodyCell,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  {t(`categories.${row.category}`)}
                  <span className="text-13 text-subtle">{t(`kinds.${row.kind}`)}</span>
                </span>
              ),
            },
            {
              key: "difficulty",
              header: t("challenges.cols.difficulty"),
              cell: (row) => (
                <Badge tone={challengeDifficultyTone[row.difficulty]} className={cellBadge}>
                  {t(`difficulties.${row.difficulty}`)}
                </Badge>
              ),
            },
            {
              key: "points",
              header: t("challenges.cols.points"),
              className: `${bodyCell} font-mono`,
              cell: (row) => (
                <span className="flex flex-col gap-0.5">
                  {f.number(row.points)}
                  <span className="text-13 text-subtle font-body">
                    {t(`challenge.scorings.${row.scoring}`)}
                  </span>
                </span>
              ),
            },
            {
              key: "flag",
              header: t("challenges.cols.flag"),
              cell: (row) => (
                <Badge tone={row.flagSet ? "green" : "warning"} className={cellBadge}>
                  {row.flagSet ? t("flag.set") : t("flag.unset")}
                </Badge>
              ),
            },
            {
              key: "languages",
              header: t("challenges.cols.languages"),
              className: bodyCell,
              cell: (row) => {
                const missing = missingLanguages(row.translations);
                return (
                  <span className="flex flex-wrap gap-1.5" data-languages={row.slug}>
                    {locales.map((language) => (
                      <Badge
                        key={language}
                        tone={missing.includes(language) ? "warning" : "muted"}
                        variant={missing.includes(language) ? "soft" : "outline"}
                        size="sm"
                        data-missing={missing.includes(language) || undefined}
                      >
                        <span lang={language}>{localeNames[language]}</span>
                        {missing.includes(language) ? `: ${t("missing")}` : null}
                      </Badge>
                    ))}
                  </span>
                );
              },
            },
            {
              key: "events",
              header: t("challenges.cols.events"),
              align: "right",
              className: `${bodyCell} font-mono`,
              cell: (row) => f.number(row.events),
            },
            {
              key: "status",
              header: t("challenges.cols.status"),
              cell: (row) => (
                <Badge tone={challengeStatusTone[row.status]} className={cellBadge}>
                  {t(`statuses.${row.status}`)}
                </Badge>
              ),
            },
          ]}
        />
      ) : (
        <EmptyState title={t("challenges.empty")} />
      )}
    </>
  );
}

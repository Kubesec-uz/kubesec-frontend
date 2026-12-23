import { AdminPageHeader, Badge, PageBlocks } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChallengeExport, ChallengeFiles } from "@/components/ctf/challenge-files";
import { ChallengeFlagForm, ChallengeStatus } from "@/components/ctf/challenge-flag";
import { ChallengeSettings } from "@/components/ctf/challenge-settings";
import { ChallengeHintsForm, ChallengeTextsForm } from "@/components/ctf/challenge-texts";
import { FilterLinks } from "@/components/filter-links";
import { Panel } from "@/components/panel";
import { isLocale, localeNames, locales, type Locale } from "@/i18n/config";
import { loadOptional } from "@/lib/api";
import { toPageNodes } from "@/lib/ctf";
import { loadCtfChallenge, loadCtfTemplates } from "@/lib/ctf-data";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { challengeDifficultyTone } from "@/lib/tones";

type Params = Promise<{ id: string }>;
type Search = Promise<{ preview?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const challenge = await loadCtfChallenge((await params).id);
  return { title: challenge.title };
}

/**
 * /ctf/challenges/[id] — the editor of a challenge (step 20, D-19.60): the texts per language,
 * the shared settings and scoring, the flag (write-only), the hints, the files, the status, the
 * learner's view (`?preview=uz|ru|en`) and the YAML export. Each part saves by itself, so a
 * refused flag does not hold back a text.
 */
export default async function CtfChallengePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ id }, { preview }] = await Promise.all([params, searchParams]);
  const [challenge, templates, t] = await Promise.all([
    loadCtfChallenge(id),
    loadCtfTemplates(),
    getTranslations("ctf.challenge"),
  ]);
  const previewed = isLocale(preview) ? preview : null;
  return (
    <>
      <AdminPageHeader
        title={<span lang="uz">{challenge.title}</span>}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={routes.ctfChallenges} className="hover:text-fg">
              {t("back")}
            </Link>
            <span className="font-mono">{challenge.slug}</span>
          </span>
        }
      />
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px]">
          <Panel id="challenge-texts" title={t("texts")}>
            <ChallengeTextsForm challenge={challenge} />
          </Panel>
          <Panel id="challenge-settings" title={t("settings")}>
            <ChallengeSettings challenge={challenge} templates={templates} />
          </Panel>
          <Panel id="challenge-hints" title={t("hintsTitle")}>
            <ChallengeHintsForm challenge={challenge} />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-[18px]">
          <Panel id="challenge-status" title={t("status")}>
            <ChallengeStatus challenge={challenge} />
          </Panel>
          <Panel id="challenge-flag" title={t("flagTitle")}>
            <ChallengeFlagForm challenge={challenge} />
          </Panel>
          <Panel id="challenge-files" title={t("filesTitle")}>
            <ChallengeFiles challenge={challenge} />
          </Panel>
          <Panel id="challenge-yaml" title={t("yamlTitle")}>
            <ChallengeExport challenge={challenge} />
          </Panel>
        </div>
      </div>
      <Panel id="preview" title={t("preview.title")}>
        <p className="text-14 text-muted m-0">{t("preview.text")}</p>
        <FilterLinks
          label={t("preview.languages")}
          items={locales.map((language) => ({
            key: language,
            label: localeNames[language],
            href: routes.ctfChallengePreview(challenge.id, language),
            active: previewed === language,
          }))}
        />
        {previewed ? <Preview id={challenge.id} locale={previewed} /> : null}
      </Panel>
    </>
  );
}

/** What a learner would get in `locale`: the API's own answer, drawn as the web app draws it. */
async function Preview({ id, locale }: { id: string; locale: Locale }) {
  const [detail, t, tc, ui] = await Promise.all([
    loadOptional((api) =>
      api.GET("/api/v1/admin/ctf/challenges/{id}/preview", {
        params: { path: { id }, query: { locale } },
      }),
    ),
    getTranslations("ctf.challenge.preview"),
    getTranslations("ctf"),
    getLocale(),
  ]);
  if (!detail) return <p className="text-14 text-warning m-0">{t("failed")}</p>;
  const f = formatsFor(ui);
  return (
    <article
      data-testid="challenge-preview"
      lang={detail.locale}
      className="border-line bg-base flex flex-col gap-4 rounded-lg border p-5"
    >
      {detail.localeFallback ? (
        <p lang={ui} className="text-13 text-warning m-0">
          {t("fallback", { language: localeNames[locale] })}
        </p>
      ) : null}
      <h3 className="font-heading text-24 text-fg m-0 font-bold wrap-anywhere">{detail.title}</h3>
      <p lang={ui} className="m-0 flex flex-wrap items-center gap-2">
        <Badge tone="muted">{tc(`categories.${detail.category}`)}</Badge>
        <Badge tone={challengeDifficultyTone[detail.difficulty]}>
          {tc(`difficulties.${detail.difficulty}`)}
        </Badge>
        <Badge tone="blue" variant="outline">
          {tc(`kinds.${detail.kind}`)}
        </Badge>
        <span className="text-14 text-green-light font-mono">
          {t("points", { n: f.number(detail.value) })}
        </span>
      </p>
      {detail.description.length ? (
        <PageBlocks
          blocks={[{ type: "richText", nodes: toPageNodes(detail.description) }]}
          labels={{ photo: "" }}
          idPrefix="challenge-preview"
        />
      ) : (
        <p lang={ui} className="text-14 text-muted m-0">
          {t("noText")}
        </p>
      )}
      {detail.attachments.length ? (
        <ul lang={ui} aria-label={t("files")} className="m-0 flex list-none flex-col gap-1 p-0">
          {detail.attachments.map((file) => (
            <li key={file.id} className="text-14 text-body font-mono break-all">
              {file.name}
            </li>
          ))}
        </ul>
      ) : null}
      {detail.hints.length ? (
        <ol lang={ui} aria-label={t("hints")} className="m-0 flex list-none flex-col gap-1 p-0">
          {detail.hints.map((hint, i) => (
            <li key={hint.id} className="text-14 text-muted">
              {t("hint", { n: i + 1, cost: f.number(hint.cost) })}
            </li>
          ))}
        </ol>
      ) : null}
    </article>
  );
}

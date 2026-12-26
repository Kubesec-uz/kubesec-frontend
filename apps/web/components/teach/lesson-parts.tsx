import type { Schemas } from "@kubesec/api-client";
import { BlocksView, type Reference } from "@kubesec/content-editor";
import { Badge, badgeVariants, Button, cn } from "@kubesec/ui";
import { localeNames, locales, type Locale } from "@kubesec/i18n";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Panel } from "@/components/teach/panel";
import { VisualEmbed } from "@/components/visual/visual-embed";
import { Link } from "@/i18n/navigation";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { draftState, mediaHref, stateTone, type Revision, type TextState } from "@/lib/teach";

/**
 * The language of the text being edited: uz, ru, en, each with its state. Links, so every
 * language has its own address (`?lang=`). Not designed: the language pills of the admin editor.
 */
export async function LanguageTabs({
  current,
  states,
  href,
}: {
  current: Locale;
  states: Schemas["ContentLocales"];
  href: (locale: Locale) => string;
}) {
  const [t, ts] = await Promise.all([
    getTranslations("teach.editor"),
    getTranslations("teach.state"),
  ]);
  return (
    <div className="flex flex-col gap-2.5">
      <nav aria-label={t("languages")} className="flex flex-wrap gap-2.5">
        {locales.map((language) => (
          <Link
            key={language}
            href={href(language)}
            aria-current={language === current ? "true" : undefined}
            data-language={language}
            className={cn(
              badgeVariants({ tone: language === current ? "blue" : "muted" }),
              "hover:text-fg min-h-11 gap-2 px-3.5",
            )}
          >
            {/* A language's own name, as in the language menu. */}
            <span lang={language}>{localeNames[language]}</span>
            <Badge tone={stateTone[states[language].state]} size="sm">
              {ts(states[language].state)}
            </Badge>
          </Link>
        ))}
      </nav>
      {current !== "uz" && states[current].state !== "published" ? (
        <p data-testid="fallback-hint" className="text-14 text-muted m-0">
          {t("fallback")}
        </p>
      ) : null}
    </div>
  );
}

/** Where the text stands in one language, and the reviewer's note when it was returned. */
export async function TextStatus({
  state,
  working,
  published,
}: {
  state: TextState;
  working: Revision | null;
  published: Revision | null;
}) {
  const [t, ts, f] = await Promise.all([
    getTranslations("teach.editor"),
    getTranslations("teach.state"),
    getLocale().then(formatters),
  ]);
  return (
    <Panel id="text-status" title={t("status.title")}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-15 text-body">{t("status.state")}</span>
        <Badge tone={stateTone[state]} data-testid="content-state">
          {ts(state)}
        </Badge>
      </div>
      <ul className="text-14 text-muted m-0 flex list-none flex-col gap-1.5 p-0">
        <li>
          {published?.publishedAt
            ? t("status.revision", {
                number: published.number ?? 0,
                date: f.dateTime(published.publishedAt),
              })
            : t("status.neverPublished")}
        </li>
        {working ? <li>{t("status.saved", { date: f.dateTime(working.updatedAt) })}</li> : null}
        {working?.state === "submitted" && working.submittedAt ? (
          <li>{t("submitted.sent", { date: f.dateTime(working.submittedAt) })}</li>
        ) : null}
      </ul>
      {working && draftState(working) === "returned" ? (
        <div
          role="note"
          data-testid="review-note"
          className="border-line-warning bg-warning-soft flex flex-col gap-1 rounded-lg border p-3"
        >
          <span className="text-14 text-warning font-semibold">{t("returned.title")}</span>
          {working.returnedAt ? (
            <span className="text-13 text-muted">
              {t("returned.at", { date: f.dateTime(working.returnedAt) })}
            </span>
          ) : null}
          <span lang={CONTENT_LANG} className="text-14 text-body wrap-anywhere whitespace-pre-line">
            {working.reviewNote}
          </span>
          <span className="text-13 text-muted">{t("returned.text")}</span>
        </div>
      ) : null}
    </Panel>
  );
}

/** One stored text drawn as readers get it: its title, its summary, its goals and its blocks. */
export async function StoredText({
  revision,
  locale,
  idPrefix,
}: {
  revision: Revision;
  locale: Locale;
  idPrefix: string;
}) {
  const messages = await getMessages();
  return (
    <div className="border-line-strong bg-base flex min-w-0 flex-col gap-4 rounded-lg border p-5">
      <p lang={locale} className="font-heading text-20 text-fg m-0 font-semibold wrap-anywhere">
        {revision.title}
      </p>
      {revision.summary ? (
        <p lang={locale} className="text-15 text-subtle m-0">
          {revision.summary}
        </p>
      ) : null}
      {revision.goals.length > 0 ? (
        <ul lang={locale} className="text-15 text-body m-0 flex flex-col gap-1 pl-5">
          {revision.goals.map((goal) => (
            <li key={goal}>{goal}</li>
          ))}
        </ul>
      ) : null}
      <BlocksView
        blocks={revision.blocks}
        lang={locale}
        mediaUrl={mediaHref}
        messages={{ preview: messages.contentBlocks.preview }}
        idPrefix={idPrefix}
        look="reading"
        // A visual lesson in the text is drawn by the reader's own renderer.
        renderVisual={(block) => <VisualEmbed block={block} />}
      />
    </div>
  );
}

/** A submitted text: read-only, with its state said, until an administrator answers. */
export async function SubmittedText({ working, locale }: { working: Revision; locale: Locale }) {
  const [t, f] = await Promise.all([getTranslations("teach.editor"), getLocale().then(formatters)]);
  return (
    <Panel id="submitted-text" title={t("submitted.title")}>
      <p className="text-14 text-muted m-0" data-testid="submitted-note">
        {working.submittedAt
          ? `${t("submitted.sent", { date: f.dateTime(working.submittedAt) })} `
          : null}
        {t("submitted.text")}
      </p>
      <StoredText revision={working} locale={locale} idPrefix="submitted-block" />
    </Panel>
  );
}

/** An earlier revision under the history (`?revision=`), drawn with the reader's renderer. */
export async function ViewedRevision({
  revision,
  locale,
  closeHref,
}: {
  revision: Revision;
  locale: Locale;
  closeHref: string;
}) {
  const [t, f] = await Promise.all([getTranslations("teach.editor"), getLocale().then(formatters)]);
  return (
    <Panel
      id="revision"
      title={t("history.viewing", {
        number: revision.number ?? 0,
        date: revision.publishedAt ? f.dateTime(revision.publishedAt) : "—",
      })}
      className="scroll-mt-6"
    >
      <StoredText revision={revision} locale={locale} idPrefix="revision-block" />
      <Button asChild variant="outline" size="md" className="self-start">
        <Link href={closeHref} scroll={false}>
          {t("history.close")}
        </Link>
      </Button>
    </Panel>
  );
}

/** The lesson's shared details as text: what a teacher sees once the lesson is published. */
export async function MetaSummary({
  meta,
  lessons,
  labs,
}: {
  meta: Schemas["LessonMeta"];
  lessons: Reference[];
  labs: Reference[];
}) {
  const [t, f] = await Promise.all([
    getTranslations("teach.editor.meta"),
    getLocale().then(formatters),
  ]);
  const level = meta.level === 1 || meta.level === 2 || meta.level === 3 ? meta.level : null;
  const names = (ids: string[], list: Reference[]) =>
    ids.map((id) => list.find((item) => item.id === id)?.title ?? id);
  const rows: { label: string; value: string[]; lang?: string }[] = [
    { label: t("level"), value: [level ? t(`levels.${level}`) : t("levelOfCourse")] },
    {
      label: t("minutes"),
      value: [meta.durationSeconds ? f.number(Math.round(meta.durationSeconds / 60)) : t("none")],
    },
    { label: t("lastChecked"), value: [meta.lastChecked ? f.date(meta.lastChecked) : t("none")] },
    {
      label: t("prerequisites"),
      value: names(meta.prerequisiteLessons, lessons),
      lang: CONTENT_LANG,
    },
    { label: t("labs"), value: names(meta.relatedLabs, labs), lang: CONTENT_LANG },
    { label: t("sources"), value: meta.sources.map((source) => `${source.title} — ${source.url}`) },
    { label: t("tools"), value: meta.toolVersions.map((tool) => `${tool.tool} ${tool.version}`) },
  ];
  return (
    <>
      <p className="text-14 text-muted m-0" data-testid="meta-locked">
        {t("locked")}
      </p>
      <dl className="m-0 flex flex-col gap-3">
        {rows.map(({ label, value, lang }) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-13 text-muted">{label}</dt>
            {value.length === 0 ? (
              <dd className="text-14 text-body m-0">{t("none")}</dd>
            ) : (
              value.map((line) => (
                <dd key={line} lang={lang} className="text-14 text-body m-0 wrap-anywhere">
                  {line}
                </dd>
              ))
            )}
          </div>
        ))}
      </dl>
    </>
  );
}

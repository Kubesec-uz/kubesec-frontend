import type { Schemas } from "@kubesec/api-client";
import { BlocksView } from "@kubesec/content-editor";
import { Badge, badgeVariants, Button, cn } from "@kubesec/ui";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Panel } from "@/components/panel";
import { localeNames, locales, type Locale } from "@/i18n/config";
import { loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import type { Revision } from "@/lib/content";
import { formatsFor } from "@/lib/format";
import { contentStateTone } from "@/lib/tones";

/** Where the admin app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

/**
 * The display names of the people a text names by id (who saved, sent, published). Someone the
 * API no longer knows is left out; the screen then shows the date alone.
 */
export async function loadNames(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const found = await Promise.all(
    wanted.map((id) =>
      loadOptional((api) => api.GET("/api/v1/admin/users/{id}", { params: { path: { id } } })),
    ),
  );
  return new Map(found.flatMap((user) => (user ? [[user.id, user.displayName] as const] : [])));
}

/**
 * The language of the text being edited: uz, ru, en, each with its state (not designed, as the
 * language pills of the page editor). Links, so every language has its own address.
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
  const t = await getTranslations("contentEditor");
  const state = states[current].state;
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
              "touch-target hover:text-fg gap-2",
            )}
          >
            {/* A language's own name, as in the language menu. */}
            <span lang={language}>{localeNames[language]}</span>
            <Badge tone={contentStateTone[states[language].state]} size="sm">
              {t(`state.${states[language].state}`)}
            </Badge>
          </Link>
        ))}
      </nav>
      {current !== "uz" && state !== "published" ? (
        <p data-testid="fallback-hint" className="text-14 text-muted m-0">
          {t("fallback")}
        </p>
      ) : null}
    </div>
  );
}

/** Where a text stands in one language: its state, who touched it last, the reviewer's note. */
export async function ContentStatus({
  state,
  working,
  published,
  names,
}: {
  state: Schemas["LocaleState"];
  working: Revision | null;
  published: Revision | null;
  names: Map<string, string>;
}) {
  const [t, locale] = await Promise.all([getTranslations("contentEditor"), getLocale()]);
  const f = formatsFor(locale);
  const by = (id: string | null | undefined) => (id ? (names.get(id) ?? null) : null);
  const line = (key: "saved" | "sent" | "returned" | "live", at: string, who: string | null) =>
    who
      ? t(`status.${key}By`, { date: f.dateTime(at), name: who })
      : t(`status.${key}`, { date: f.dateTime(at) });
  return (
    <Panel id="content-status" title={t("status.title")}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-15 text-body">{t("status.state")}</span>
        <Badge tone={contentStateTone[state]} data-testid="content-state">
          {t(`state.${state}`)}
        </Badge>
      </div>
      <ul className="text-14 text-muted m-0 flex list-none flex-col gap-1.5 p-0">
        {published?.publishedAt ? (
          <li>
            {t("status.revision", { number: published.number ?? 0 })}{" "}
            {line("live", published.publishedAt, by(published.publishedBy))}
          </li>
        ) : (
          <li>{t("status.neverPublished")}</li>
        )}
        {working ? (
          <li>{line("saved", working.updatedAt, by(working.updatedBy ?? working.createdBy))}</li>
        ) : null}
        {working?.state === "submitted" && working.submittedAt ? (
          <li>{line("sent", working.submittedAt, by(working.submittedBy))}</li>
        ) : null}
      </ul>
      {working?.state === "draft" && working.reviewNote ? (
        <div
          data-testid="review-note"
          className="border-line-warning bg-warning-soft flex flex-col gap-1 rounded-lg border p-3"
        >
          <span className="text-13 text-warning">
            {working.returnedAt
              ? line("returned", working.returnedAt, null)
              : t("status.returnedNote")}
          </span>
          <span className="text-14 text-body wrap-anywhere">{working.reviewNote}</span>
        </div>
      ) : null}
    </Panel>
  );
}

/** One stored text drawn as readers get it: its title, its summary and its blocks. */
async function StoredText({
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
      <p lang={locale} className="font-heading text-20 text-fg m-0 font-semibold">
        {revision.title}
      </p>
      {revision.summary ? (
        <p lang={locale} className="text-15 text-subtle m-0">
          {revision.summary}
        </p>
      ) : null}
      <BlocksView
        blocks={revision.blocks}
        lang={locale}
        mediaUrl={mediaUrl}
        messages={{ preview: messages.pages.preview, types: messages.pages.types }}
        idPrefix={idPrefix}
      />
    </div>
  );
}

/**
 * Review mode: what readers have now beside what was sent for review (a diff is not drawn; the
 * two texts are, with the shared renderer).
 */
export async function ReviewCompare({
  working,
  published,
  locale,
  names,
}: {
  working: Revision;
  published: Revision | null;
  locale: Locale;
  names: Map<string, string>;
}) {
  const [t, adminLocale] = await Promise.all([getTranslations("contentEditor"), getLocale()]);
  const f = formatsFor(adminLocale);
  const author = working.submittedBy ? names.get(working.submittedBy) : null;
  return (
    <Panel id="review" title={t("review.title")} className="scroll-mt-20">
      <p className="text-14 text-muted m-0">
        {working.submittedAt
          ? author
            ? t("status.sentBy", { date: f.dateTime(working.submittedAt), name: author })
            : t("status.sent", { date: f.dateTime(working.submittedAt) })
          : null}{" "}
        {t("review.text")}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-[18px]">
        <section aria-labelledby="review-published" className="flex min-w-0 flex-col gap-2.5">
          <h3 id="review-published" className="text-15 text-fg m-0 font-semibold">
            {published
              ? t("review.published", { number: published.number ?? 0 })
              : t("review.publishedNone")}
          </h3>
          {published ? (
            <StoredText revision={published} locale={locale} idPrefix="review-published-block" />
          ) : (
            <p className="text-14 text-muted m-0">{t("review.first")}</p>
          )}
        </section>
        <section aria-labelledby="review-submitted" className="flex min-w-0 flex-col gap-2.5">
          <h3 id="review-submitted" className="text-15 text-fg m-0 font-semibold">
            {t("review.submitted")}
          </h3>
          <StoredText revision={working} locale={locale} idPrefix="review-submitted-block" />
        </section>
      </div>
    </Panel>
  );
}

/** An earlier revision under the history (`?revision=`), drawn with the shared renderer. */
export async function ViewedRevision({
  revision,
  locale,
  closeHref,
}: {
  revision: Revision;
  locale: Locale;
  closeHref: string;
}) {
  const [t, adminLocale] = await Promise.all([getTranslations("contentEditor"), getLocale()]);
  const f = formatsFor(adminLocale);
  return (
    <Panel
      id="revision"
      title={t("history.viewing", {
        number: revision.number ?? 0,
        date: revision.publishedAt ? f.dateTime(revision.publishedAt) : "—",
      })}
      className="scroll-mt-20"
    >
      <StoredText revision={revision} locale={locale} idPrefix="revision-block" />
      <Button asChild {...outlineButton} className="self-start px-[22px]">
        <Link href={closeHref}>{t("history.close")}</Link>
      </Button>
    </Panel>
  );
}

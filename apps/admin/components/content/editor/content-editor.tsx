"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  adoptAnchors,
  blocksWithIssues,
  BlockListEditor,
  checkBlocks,
  ContentPreview,
  fromEditor,
  issuesFromPointers,
  LIMITS,
  problemOf,
  toEditor,
  type BlockType,
  type EditorBlock,
  type Issue,
  type Reference,
} from "@kubesec/content-editor";
import { Badge, Button, DataTable, Field, Input, SaveStatus, Textarea } from "@kubesec/ui";
import { useLocale, useMessages, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { uploadImage } from "@/components/content/pages/page-editor";
import { FormError } from "@/components/form-error";
import { ConfirmDialog, NoteDialog } from "@/components/forms/ask-dialog";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { Panel } from "@/components/panel";
import type { Locale } from "@/i18n/config";
import {
  discardContentDraft,
  loadWorkingCopy,
  moveContent,
  restoreContentRevision,
  returnContent,
  saveContentDraft,
} from "@/lib/actions/content";
import { outlineButton } from "@/lib/buttons";
import { DOC_SLUG, linesOf, type ContentKind, type Revision } from "@/lib/content";
import { formatsFor } from "@/lib/format";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { contentStateTone } from "@/lib/tones";
import { ImportExport } from "./import-export";

export type RevisionRow = {
  id: string;
  number: number;
  state: Schemas["RevisionState"];
  /** Already written in the admin's language. */
  publishedAt: string;
  publishedBy: string | null;
};

type Form = {
  title: string;
  summary: string;
  shortTitle: string;
  /** One goal per line. */
  goals: string;
  slug: string;
  label: string;
  blocks: EditorBlock[];
};
type Doing = "save" | "submit" | "publish" | "discard" | "restore" | "return";
/** Someone else's copy that was saved after this form was opened. */
type Stale = { working: Revision | null; by: string | null };

/** Where the admin app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

const TITLE_MAX = 200;
const SUMMARY_MAX = 600;
const GOALS_MAX = 12;

/** What the form starts with: the working copy, else what is published, else nothing. */
const formOf = (revision: Revision | null, generation: number): Form => ({
  title: revision?.title ?? "",
  summary: revision?.summary ?? "",
  shortTitle: revision?.shortTitle ?? "",
  goals: (revision?.goals ?? []).join("\n"),
  slug: revision?.slug ?? "",
  label: revision?.label ?? "",
  // The keys change with every reset, so the fields of an old block are never reused.
  blocks: toEditor(revision?.blocks ?? [], (index) => `g${generation}b${index}`),
});

/**
 * The editor of a lesson's or a docs page's text in one language (step 21): title, summary and
 * the blocks, with the preview, the import and export of Markdown, and the publishing history.
 *
 * "Save draft" keeps the text as the working copy and tells the API which copy the form started
 * from; when someone else saved since (409 `stale-draft`), the form keeps what was typed and
 * offers to load the other text or to save this one over it. "Send for review" hands the copy to
 * an administrator, who returns it with a note or publishes it; "Publish" asks first.
 */
export function ContentEditor({
  kind,
  id,
  locale,
  working,
  published,
  revisions,
  viewedId,
  hrefs,
  types,
  references,
  blocksOptional,
  docs,
  aside,
  children,
}: {
  kind: ContentKind;
  id: string;
  locale: Locale;
  working: Revision | null;
  published: Revision | null;
  revisions: RevisionRow[];
  /** The revision shown under the history (`?revision=`), for its row's mark. */
  viewedId: string | null;
  /** `revision` has `{id}` where the revision's id goes (a function cannot come from the server). */
  hrefs: { self: string; revision: string; export: string };
  /** The block types "add" offers. */
  types: readonly BlockType[];
  references: {
    quizzes: Reference[];
    labs: Reference[];
    lectures: Reference[];
    /** The visual lessons; without the list the block takes an id as text. */
    visuals?: Reference[];
  };
  /** A video, lab or quiz lesson: the text is an addition and may be empty. */
  blocksOptional: boolean;
  /** A docs page: its slug in this language and the address that makes. */
  docs?: { sectionPath: string; uzbekSlug: string | null };
  /** The side column (320 px on the board): state and shared metadata. */
  aside: ReactNode;
  /** Between the text fields and the blocks: the kind's own form. */
  children?: ReactNode;
}) {
  const t = useTranslations("contentEditor");
  const tf = useTranslations("form");
  const messages = useMessages().pages;
  const adminLocale = useLocale();
  const router = useRouter();
  const [generation, setGeneration] = useState(0);
  const [form, setForm] = useState(() => formOf(working ?? published, 0));
  const [dirty, setDirty] = useState(false);
  /** The copy this form started from: sent with a save, so a newer one is not overwritten. */
  const [base, setBase] = useState<string | null>(working?.updatedAt ?? null);
  const [state, setState] = useState(working?.state ?? null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [stale, setStale] = useState<Stale | null>(null);
  const [asking, setAsking] = useState<"publish" | "discard" | "return" | "load" | null>(null);
  const [restoring, setRestoring] = useState<RevisionRow | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [pending, startTransition] = useTransition();
  const preview = useRef<HTMLDivElement>(null);
  const lesson = kind === "lessons";
  const submitted = state === "submitted";

  const edit = (changed: Partial<Form>) => {
    setForm((old) => ({ ...old, ...changed }));
    setDirty(true);
    setDone(null);
  };
  /** The form again from a stored copy (after publishing, restoring, importing, loading). */
  const reset = (revision: Revision | null, copy: Revision | null) => {
    setGeneration(generation + 1);
    setForm(formOf(revision, generation + 1));
    setDirty(false);
    setIssues([]);
    setStale(null);
    setBase(copy?.updatedAt ?? null);
    setState(copy?.state ?? null);
  };
  const draft = (baseUpdatedAt: string | null): Schemas["ContentDraft"] => ({
    title: form.title.trim(),
    summary: form.summary.trim(),
    blocks: fromEditor(form.blocks),
    baseUpdatedAt,
    ...(lesson
      ? { shortTitle: form.shortTitle.trim() || null, goals: linesOf(form.goals) }
      : { slug: form.slug.trim() || null, label: form.label.trim() || null }),
  });

  /** Runs an action and shows how it went; a refusal with JSON pointers marks the fields. */
  const run = <T,>(
    what: Doing,
    action: () => Promise<ActionResult<T>>,
    after: (data: T) => string,
  ) =>
    new Promise<ActionResult<T>>((resolve) => {
      setDoing(what);
      setResult(null);
      setDone(null);
      startTransition(async () => {
        const answer = await action();
        // Someone saved since: show whose copy it is now, and keep what is typed here.
        const other =
          !answer.ok && answer.code === "stale-draft"
            ? await loadWorkingCopy(kind, id, locale)
            : null;
        startTransition(() => {
          if (answer.ok) {
            setDone(after(answer.data));
          } else if (other?.ok) {
            setStale(other.data);
          } else {
            // Refusals that have a field are said there; the bar names the blocks.
            const found = issuesFromPointers(answer.fields ?? []);
            setIssues(found);
            setResult(found.length > 0 ? null : answer);
          }
          resolve(answer);
        });
      });
    });

  /** The form's own check; false (and the fields marked) when something is wrong. */
  const valid = () => {
    const found: Issue[] = [];
    const length = [...form.title.trim()].length;
    if (length === 0) found.push({ block: null, field: "title", problem: "required" });
    else if (length > TITLE_MAX) found.push({ block: null, field: "title", problem: "tooLong" });
    if ([...form.summary.trim()].length > SUMMARY_MAX) {
      found.push({ block: null, field: "summary", problem: "tooLong" });
    }
    if (lesson && linesOf(form.goals).length > GOALS_MAX) {
      found.push({ block: null, field: "goals", problem: "tooMany" });
    }
    if (!lesson && form.slug.trim() !== "" && !DOC_SLUG.test(form.slug.trim())) {
      found.push({ block: null, field: "slug", problem: "anchor" });
    }
    found.push(
      ...checkBlocks(form.blocks, { max: LIMITS.contentBlocks, min: blocksOptional ? 0 : 1 }),
    );
    setIssues(found);
    setResult(null);
    setDone(null);
    return found.length === 0;
  };

  /** After a save: the copy is the base of the next one, and its new anchors are in the form. */
  const saved = (revision: Revision) => {
    setForm((old) => ({ ...old, blocks: adoptAnchors(old.blocks, revision.blocks) }));
    setDirty(false);
    setStale(null);
    setBase(revision.updatedAt);
    setState(revision.state);
  };

  const save = (over: string | null = base) => {
    if (!valid()) return;
    void run(
      "save",
      () => saveContentDraft(kind, id, locale, draft(over)),
      (revision) => {
        saved(revision);
        return t("said.saved");
      },
    );
  };

  /** What to save before the copy moves on; `null` when it is as the server has it. */
  const unsaved = () => (dirty || base === null ? draft(base) : null);

  const fieldProblem = (field: string) => {
    const problem = problemOf(issues, null, field);
    return problem ? messages.problems[problem] : undefined;
  };
  const marked = blocksWithIssues(issues);
  const busy = (what: Doing) =>
    pending && doing === what ? { loading: true } : { loading: false, disabled: pending };
  const address = docs
    ? [docs.sectionPath, form.slug.trim() || docs.uzbekSlug || "…"].filter(Boolean).join("/")
    : null;

  return (
    <>
      {/* The board's frame: the main column and a 320 px side column that wraps under it. */}
      <div className="flex flex-wrap items-start gap-[18px]">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-[18px]">
          {/*
            Only the text fields are in the form (Enter saves, and the bar's button belongs to
            it): the kind's own form comes next and a form cannot hold another one. The blocks
            keep their values here, so they need no form around them.
          */}
          <form
            id="content-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <Panel id="content-fields" title={t(lesson ? "text.lesson" : "text.docs")}>
              <Field label={t("fields.title")} error={fieldProblem("title")}>
                <Input
                  lang={locale}
                  size="md"
                  required
                  aria-required
                  maxLength={TITLE_MAX}
                  value={form.title}
                  onChange={(event) => edit({ title: event.target.value })}
                />
              </Field>
              <Field
                label={t("fields.summary")}
                hint={t("fields.summaryHint")}
                error={fieldProblem("summary")}
              >
                <Textarea
                  lang={locale}
                  rows={2}
                  maxLength={SUMMARY_MAX}
                  value={form.summary}
                  onChange={(event) => edit({ summary: event.target.value })}
                />
              </Field>
              {lesson ? (
                <>
                  <Field
                    label={t("fields.goals")}
                    hint={t("fields.goalsHint")}
                    error={fieldProblem("goals")}
                  >
                    <Textarea
                      lang={locale}
                      rows={3}
                      value={form.goals}
                      onChange={(event) => edit({ goals: event.target.value })}
                    />
                  </Field>
                  <Field
                    label={t("fields.shortTitle")}
                    hint={t("fields.shortTitleHint")}
                    error={fieldProblem("shortTitle")}
                    className="max-w-[420px]"
                  >
                    <Input
                      lang={locale}
                      size="md"
                      maxLength={TITLE_MAX}
                      value={form.shortTitle}
                      onChange={(event) => edit({ shortTitle: event.target.value })}
                    />
                  </Field>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3.5">
                    <Field
                      label={t("fields.slug")}
                      hint={t(locale === "uz" ? "fields.slugHintUz" : "fields.slugHint")}
                      error={fieldProblem("slug")}
                      className="flex-[1_1_260px]"
                    >
                      <Input
                        size="md"
                        className="font-mono"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={120}
                        value={form.slug}
                        onChange={(event) => edit({ slug: event.target.value })}
                      />
                    </Field>
                    <Field
                      label={t("fields.label")}
                      hint={t("fields.labelHint")}
                      error={fieldProblem("label")}
                      className="flex-[1_1_260px]"
                    >
                      <Input
                        lang={locale}
                        size="md"
                        maxLength={TITLE_MAX}
                        value={form.label}
                        onChange={(event) => edit({ label: event.target.value })}
                      />
                    </Field>
                  </div>
                  <p className="text-14 text-muted m-0">
                    {t("fields.address")}{" "}
                    <span data-testid="doc-path" className="text-body font-mono wrap-anywhere">
                      /{locale}/docs/{address}
                    </span>
                  </p>
                </>
              )}
            </Panel>
          </form>

          {children}

          <BlockListEditor
            blocks={form.blocks}
            onChange={(blocks) => edit({ blocks })}
            tools={{
              messages,
              lang: locale,
              mediaUrl,
              upload: uploadImage,
              issues,
              types,
              maxBlocks: LIMITS.contentBlocks,
              anchors: true,
              ...references,
            }}
          />

          {previewing ? (
            <div ref={preview} tabIndex={-1} className="outline-none">
              <ContentPreview
                blocks={form.blocks}
                lang={locale}
                mediaUrl={mediaUrl}
                messages={messages}
                look="reading"
                names={references}
              />
            </div>
          ) : null}

          <ImportExport
            kind={kind}
            id={id}
            locale={locale}
            exportHref={hrefs.export}
            canExport={base !== null || published !== null}
            disabled={pending || submitted}
            onImported={(revision) => {
              reset(revision, revision);
              setDone(t("said.imported"));
            }}
          />

          <Panel id="history" title={t("history.title")}>
            {revisions.length === 0 ? (
              <p className="text-14 text-muted m-0">{t("history.empty")}</p>
            ) : (
              <DataTable
                // Not the panel's title: two regions of one page need two names.
                caption={t("history.table")}
                minWidth={620}
                rows={revisions}
                rowKey={(row) => row.id}
                columns={[
                  {
                    key: "number",
                    header: t("history.number"),
                    className: primaryCell,
                    cell: (row) => t("history.revision", { number: row.number }),
                  },
                  {
                    key: "state",
                    header: t("history.state"),
                    cell: (row) => (
                      <Badge tone={contentStateTone[row.state]} className={cellBadge}>
                        {t(`state.${row.state}`)}
                      </Badge>
                    ),
                  },
                  {
                    key: "publishedAt",
                    header: t("history.date"),
                    className: bodyCell,
                    cell: (row) => (
                      <span className="flex flex-col">
                        {row.publishedAt}
                        {row.publishedBy ? (
                          <span className="text-13 text-subtle">{row.publishedBy}</span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "actions",
                    header: t("history.actions"),
                    cell: (row) => (
                      <span className="flex flex-wrap items-center gap-3">
                        <Link
                          href={hrefs.revision.replace("{id}", row.id)}
                          aria-label={t("history.viewName", { number: row.number })}
                          aria-current={row.id === viewedId ? "true" : undefined}
                          className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
                        >
                          {t("history.view")}
                        </Link>
                        <button
                          type="button"
                          disabled={pending || submitted}
                          aria-label={t("history.restoreName", { number: row.number })}
                          onClick={() => setRestoring(row)}
                          className="text-accent hover:text-accent-hover touch-target border-0 bg-transparent p-0 underline underline-offset-2 disabled:opacity-50"
                        >
                          {t("history.restore")}
                        </button>
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </Panel>
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-[18px] lg:max-w-[360px]">
          {aside}
        </div>
      </div>

      {/* The board's bottom bar: what is unsaved on the left, the actions on the right. */}
      <section
        aria-label={t("bar.label")}
        className="border-line-strong bg-surface rounded-card flex flex-col gap-3 border px-5 py-4"
      >
        {stale ? (
          <div
            role="alert"
            data-testid="stale-draft"
            className="border-line-warning bg-warning-soft flex flex-col gap-2.5 rounded-lg border p-3.5"
          >
            <span className="text-15 text-fg font-semibold">{t("stale.title")}</span>
            <span className="text-14 text-body">
              {stale.working
                ? t("stale.text", {
                    name: stale.by ?? t("stale.someone"),
                    date: formatsFor(adminLocale).dateTime(stale.working.updatedAt),
                  })
                : t("stale.gone")}
            </span>
            <span className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={pending}
                onClick={() => setAsking("load")}
              >
                {t("stale.load")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                {...busy("save")}
                onClick={() => save(stale.working?.updatedAt ?? null)}
              >
                {t("stale.overwrite")}
              </Button>
            </span>
          </div>
        ) : null}
        {issues.length > 0 ? (
          <div role="alert" className="text-14 text-danger flex flex-col gap-1">
            <span>{t("bar.fix")}</span>
            {marked.length > 0 ? (
              <span>
                {t("bar.fixBlocks", { blocks: marked.map((index) => index + 1).join(", ") })}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-14 text-muted" data-testid="content-dirty">
            {dirty ? t("bar.unsaved") : submitted ? t("bar.submitted") : t("bar.clean")}
          </span>
          <span className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              {...outlineButton}
              aria-expanded={previewing}
              onClick={() => {
                setPreviewing(!previewing);
                // Once drawn: the preview is where the eyes and the keyboard go next.
                if (!previewing) setTimeout(() => preview.current?.focus(), 0);
              }}
            >
              {t(previewing ? "bar.hidePreview" : "bar.preview")}
            </Button>
            <Button type="submit" form="content-form" {...outlineButton} {...busy("save")}>
              {t("bar.save")}
            </Button>
            {submitted ? (
              <Button
                type="button"
                {...outlineButton}
                {...busy("return")}
                onClick={() => setAsking("return")}
              >
                {t("bar.return")}
              </Button>
            ) : (
              <Button
                type="button"
                {...outlineButton}
                {...busy("submit")}
                onClick={() => {
                  if (!valid()) return;
                  void run(
                    "submit",
                    () => moveContent("submit", kind, id, locale, unsaved()),
                    (revision) => {
                      saved(revision);
                      return t("said.submitted");
                    },
                  );
                }}
              >
                {t("bar.submit")}
              </Button>
            )}
            <Button
              type="button"
              size="lg"
              {...busy("publish")}
              onClick={() => {
                if (valid()) setAsking("publish");
              }}
            >
              {t("bar.publish")}
            </Button>
            {base !== null && !submitted ? (
              <Button
                type="button"
                variant="danger-outline"
                size="lg"
                {...busy("discard")}
                onClick={() => setAsking("discard")}
              >
                {t("bar.discard")}
              </Button>
            ) : null}
          </span>
        </div>
        <SaveStatus
          className="empty:hidden"
          saving={pending}
          savingLabel={tf("saving")}
          saved={done !== null}
          savedLabel={done ?? ""}
        />
        <FormError result={result} />
      </section>

      <ConfirmDialog
        open={asking === "publish"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("publishConfirm.title")}
        text={t("publishConfirm.text")}
        action={t("publishConfirm.action")}
        run={async () => {
          await run(
            "publish",
            () => moveContent("publish", kind, id, locale, unsaved()),
            (live) => {
              reset(live, null);
              return t("said.published", { number: live.number ?? 0 });
            },
          );
          // How it went is said in the bar, where the marked fields are named.
          return { ok: true, data: null };
        }}
      />
      <ConfirmDialog
        open={asking === "discard"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("discardConfirm.title")}
        text={t("discardConfirm.text")}
        action={t("discardConfirm.action")}
        run={async () => {
          await run(
            "discard",
            () => discardContentDraft(kind, id, locale),
            () => {
              reset(published, null);
              return t("said.discarded");
            },
          );
          return { ok: true, data: null };
        }}
      />
      <ConfirmDialog
        open={asking === "load"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("stale.loadConfirm.title")}
        text={t("stale.loadConfirm.text")}
        action={t("stale.loadConfirm.action")}
        run={async () => {
          if (stale) reset(stale.working ?? published, stale.working);
          setDone(t("said.loaded"));
          return { ok: true, data: null };
        }}
      />
      <NoteDialog
        open={asking === "return"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("returnDialog.title")}
        text={t("returnDialog.text")}
        action={t("returnDialog.action")}
        label={t("returnDialog.note")}
        run={async (note) => {
          await run(
            "return",
            () => returnContent(kind, id, locale, note),
            (revision) => {
              saved(revision);
              return t("said.returned");
            },
          );
          return { ok: true, data: null };
        }}
      />
      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => (open ? undefined : setRestoring(null))}
        title={t("history.restoreConfirm.title", { number: restoring?.number ?? 0 })}
        text={t("history.restoreConfirm.text")}
        action={t("history.restoreConfirm.action")}
        run={async () => {
          const row = restoring;
          if (!row) return { ok: true, data: null };
          const answer = await run(
            "restore",
            () => restoreContentRevision(kind, id, locale, row.id),
            (restored) => {
              reset(restored, restored);
              return t("said.restored", { number: row.number });
            },
          );
          // Back to the form, without the revision that was being looked at.
          if (answer.ok) router.replace(hrefs.self, { scroll: false });
          return { ok: true, data: null };
        }}
      />
      <UnsavedGuard dirty={dirty} />
    </>
  );
}

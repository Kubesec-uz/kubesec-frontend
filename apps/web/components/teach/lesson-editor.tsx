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
  READING_TYPES,
  toEditor,
  type EditorBlock,
  type Issue,
  type Reference,
} from "@kubesec/content-editor";
import { Badge, Button, DataTable, Field, Input, SaveStatus, Textarea } from "@kubesec/ui";
import type { Locale } from "@kubesec/i18n";
import { useMessages, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { FormError } from "@/components/form-error";
import { ConfirmDialog } from "@/components/teach/confirm-dialog";
import { Panel } from "@/components/teach/panel";
import { Link, useRouter } from "@/i18n/navigation";
import {
  discardLessonDraft,
  loadLessonWorkingCopy,
  restoreLessonRevision,
  saveLessonDraft,
  submitLesson,
  uploadTeacherImage,
} from "@/lib/actions/teach";
import { useFormat } from "@/lib/format";
import { linesOf, mediaHref, stateTone, type Revision } from "@/lib/teach";

export type RevisionRow = {
  id: string;
  number: number;
  state: Schemas["RevisionState"];
  /** Already written in the page's language. */
  publishedAt: string;
};

type Form = {
  title: string;
  summary: string;
  shortTitle: string;
  /** One goal per line. */
  goals: string;
  blocks: EditorBlock[];
};
type Doing = "save" | "submit" | "discard" | "restore";
type FieldProblem = "required" | "tooLong" | "tooMany";

const TITLE_MAX = 200;
const SUMMARY_MAX = 600;
const GOALS_MAX = 12;

/** What the form starts with: the working copy, else what is published, else nothing. */
const formOf = (revision: Revision | null, generation: number): Form => ({
  title: revision?.title ?? "",
  summary: revision?.summary ?? "",
  shortTitle: revision?.shortTitle ?? "",
  goals: (revision?.goals ?? []).join("\n"),
  // The keys change with every reset, so the fields of an old block are never reused.
  blocks: toEditor(revision?.blocks ?? [], (index) => `g${generation}b${index}`),
});

/**
 * The teacher's editor of a lesson's text in one language (step 21): title, summary, goals and
 * the blocks of `@kubesec/content-editor`, the same block editor the admin panel has, with the
 * reader's renderer as its preview and the publishing history.
 *
 * "Save draft" keeps the text as the working copy and tells the API which copy the form started
 * from; when someone else saved since (409 `stale-draft`) the form keeps what was typed and
 * offers to load the other text or to save this one over it. "Submit for review" hands the copy
 * to an administrator: a teacher does not publish. A submitted copy is not edited here; the page
 * shows it read-only instead of this form.
 */
export function LessonEditor({
  id,
  locale,
  working,
  published,
  revisions,
  viewedId,
  hrefs,
  references,
  visualViews,
  blocksOptional,
}: {
  id: string;
  locale: Locale;
  working: Revision | null;
  published: Revision | null;
  revisions: RevisionRow[];
  /** The revision shown under the history (`?revision=`), for its row's mark. */
  viewedId: string | null;
  /** `revision` has `{id}` where the revision's id goes (a function cannot come from the server). */
  hrefs: { self: string; revision: string };
  references: { quizzes: Reference[]; labs: Reference[]; visuals: Reference[] };
  /**
   * The visual lessons of the stored text, drawn by the reader's renderer on the server, by
   * their id. One chosen in the form since has no drawing yet: the preview shows its card.
   */
  visualViews: Record<string, ReactNode>;
  /** A video, lab, quiz or visual lesson: the text is an addition and may be empty. */
  blocksOptional: boolean;
}) {
  const t = useTranslations("teach.editor");
  const ts = useTranslations("teach.state");
  // The block editor is a package without texts of its own: it gets this app's.
  const messages = useMessages().contentBlocks;
  const f = useFormat();
  const router = useRouter();
  const [generation, setGeneration] = useState(0);
  const [form, setForm] = useState(() => formOf(working ?? published, 0));
  const [dirty, setDirty] = useState(false);
  /** The copy this form started from: sent with a save, so a newer one is not overwritten. */
  const [base, setBase] = useState<string | null>(working?.updatedAt ?? null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  /** Someone else's copy that was saved after this form was opened (`null` inside: it is gone). */
  const [stale, setStale] = useState<{ working: Revision | null } | null>(null);
  const [asking, setAsking] = useState<"discard" | "load" | null>(null);
  const [restoring, setRestoring] = useState<RevisionRow | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [pending, startTransition] = useTransition();
  const preview = useRef<HTMLDivElement>(null);

  // Closing or reloading the tab with unsaved text: the browser asks.
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  const edit = (changed: Partial<Form>) => {
    setForm((old) => ({ ...old, ...changed }));
    setDirty(true);
    setDone(null);
  };
  /** The form again from a stored copy (after restoring, loading, discarding). */
  const reset = (revision: Revision | null, copy: Revision | null) => {
    setGeneration(generation + 1);
    setForm(formOf(revision, generation + 1));
    setDirty(false);
    setIssues([]);
    setStale(null);
    setBase(copy?.updatedAt ?? null);
  };
  const draft = (baseUpdatedAt: string | null): Schemas["ContentDraft"] => ({
    title: form.title.trim(),
    summary: form.summary.trim(),
    blocks: fromEditor(form.blocks),
    baseUpdatedAt,
    shortTitle: form.shortTitle.trim() || null,
    goals: linesOf(form.goals),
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
        // Someone saved since: show that copy's date, and keep what is typed here.
        const other =
          !answer.ok && answer.code === "stale-draft"
            ? await loadLessonWorkingCopy(id, locale)
            : null;
        startTransition(() => {
          if (answer.ok) {
            setDone(after(answer.data));
          } else if (other?.ok) {
            setStale({ working: other.data });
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
    if (linesOf(form.goals).length > GOALS_MAX) {
      found.push({ block: null, field: "goals", problem: "tooMany" });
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
  };

  const save = (over: string | null = base) => {
    if (!valid()) return;
    void run(
      "save",
      () => saveLessonDraft(id, locale, draft(over)),
      (revision) => {
        saved(revision);
        return t("said.saved");
      },
    );
  };

  const fieldProblem = (field: string) => {
    const problem = problemOf(issues, null, field);
    if (!problem) return undefined;
    const own: FieldProblem[] = ["required", "tooLong", "tooMany"];
    return own.includes(problem as FieldProblem)
      ? t(`problems.${problem as FieldProblem}`)
      : messages.problems[problem];
  };
  const marked = blocksWithIssues(issues);
  const busy = (what: Doing) =>
    pending && doing === what ? { loading: true } : { loading: false, disabled: pending };

  return (
    <>
      {/*
        Only the text fields are in the form (Enter saves, and the bar's button belongs to it).
        The blocks keep their values in this component, so they need no form around them.
      */}
      <form
        id="lesson-text-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Panel id="lesson-text" title={t("text")}>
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
        </Panel>
      </form>

      <BlockListEditor
        blocks={form.blocks}
        onChange={(blocks) => edit({ blocks })}
        tools={{
          messages,
          lang: locale,
          mediaUrl: mediaHref,
          upload: uploadImage,
          issues,
          types: READING_TYPES,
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
            mediaUrl={mediaHref}
            messages={messages}
            look="reading"
            names={references}
            renderVisual={(block) => visualViews[block.visualId]}
            titleId="lesson-preview-title"
          />
        </div>
      ) : null}

      <Panel id="lesson-history" title={t("history.title")}>
        {revisions.length === 0 ? (
          <p className="text-14 text-muted m-0">{t("history.empty")}</p>
        ) : (
          <>
            <p className="text-14 text-muted m-0">{t("history.text")}</p>
            <DataTable
              // Not the panel's title: two regions of one page need two names.
              caption={t("history.table")}
              minWidth={560}
              rows={revisions}
              rowKey={(row) => row.id}
              columns={[
                {
                  key: "number",
                  header: t("history.number"),
                  cell: (row) => t("history.revision", { number: row.number }),
                },
                {
                  key: "state",
                  header: t("history.state"),
                  cell: (row) => (
                    <Badge tone={stateTone[row.state]} size="sm">
                      {ts(row.state)}
                    </Badge>
                  ),
                },
                { key: "publishedAt", header: t("history.date"), cell: (row) => row.publishedAt },
                {
                  key: "actions",
                  header: t("history.actions"),
                  cell: (row) => (
                    <span className="flex flex-wrap items-center gap-2.5">
                      <Button asChild variant="outline" size="compact">
                        <Link
                          href={hrefs.revision.replace("{id}", row.id)}
                          scroll={false}
                          aria-label={t("history.viewName", { number: row.number })}
                          aria-current={row.id === viewedId ? "true" : undefined}
                        >
                          {t("history.view")}
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="compact"
                        disabled={pending}
                        aria-label={t("history.restoreName", { number: row.number })}
                        onClick={() => setRestoring(row)}
                      >
                        {t("history.restore")}
                      </Button>
                    </span>
                  ),
                },
              ]}
            />
          </>
        )}
      </Panel>

      {/* The bottom bar: what is unsaved on the left, the actions on the right. */}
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
                ? t("stale.text", { date: f.dateTime(stale.working.updatedAt) })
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
            {dirty ? t("bar.unsaved") : t("bar.clean")}
          </span>
          <span className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="md"
              aria-expanded={previewing}
              onClick={() => {
                setPreviewing(!previewing);
                // Once drawn: the preview is where the eyes and the keyboard go next.
                if (!previewing) setTimeout(() => preview.current?.focus(), 0);
              }}
            >
              {t(previewing ? "bar.hidePreview" : "bar.preview")}
            </Button>
            <Button
              type="submit"
              form="lesson-text-form"
              variant="outline"
              size="md"
              {...busy("save")}
            >
              {t("bar.save")}
            </Button>
            <Button
              type="button"
              size="md"
              {...busy("submit")}
              onClick={() => {
                if (!valid()) return;
                void run(
                  "submit",
                  // The form is saved first when it differs from the stored copy.
                  () => submitLesson(id, locale, dirty || base === null ? draft(base) : null),
                  () => {
                    setDirty(false);
                    // The page draws a submitted text read-only: ask for it again.
                    router.refresh();
                    return t("said.submitted");
                  },
                );
              }}
            >
              {t("bar.submit")}
            </Button>
            {base !== null ? (
              <Button
                type="button"
                variant="danger-outline"
                size="md"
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
          savingLabel={t("bar.saving")}
          saved={done !== null}
          savedLabel={done ?? ""}
        />
        {result && !result.ok && result.code === "forbidden" && doing === "restore" ? (
          <p role="alert" className="text-14 text-warning m-0">
            {t("history.notYours")}
          </p>
        ) : (
          <FormError result={result} />
        )}
      </section>

      <ConfirmDialog
        open={asking === "discard"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("discardConfirm.title")}
        text={t("discardConfirm.text")}
        action={t("discardConfirm.action")}
        cancel={t("cancel")}
        danger
        run={async () => {
          await run(
            "discard",
            () => discardLessonDraft(id, locale),
            () => {
              reset(published, null);
              return t("said.discarded");
            },
          );
        }}
      />
      <ConfirmDialog
        open={asking === "load"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("stale.loadConfirm.title")}
        text={t("stale.loadConfirm.text")}
        action={t("stale.loadConfirm.action")}
        cancel={t("cancel")}
        run={() => {
          if (stale) reset(stale.working ?? published, stale.working);
          setDone(t("said.loaded"));
        }}
      />
      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => (open ? undefined : setRestoring(null))}
        title={t("history.restoreConfirm.title", { number: restoring?.number ?? 0 })}
        text={t("history.restoreConfirm.text")}
        action={t("history.restoreConfirm.action")}
        cancel={t("cancel")}
        run={async () => {
          const row = restoring;
          if (!row) return;
          const answer = await run(
            "restore",
            () => restoreLessonRevision(id, locale, row.id),
            (restored) => {
              reset(restored, restored);
              return t("said.restored", { number: row.number });
            },
          );
          // Back to the form, without the revision that was being looked at.
          if (answer.ok) router.replace(hrefs.self, { scroll: false });
        }}
      />
    </>
  );
}

/** Sends an image through the Server Action; a refusal is worded as every form error is. */
async function uploadImage(file: File) {
  const form = new FormData();
  form.set("file", file);
  const answer = await uploadTeacherImage(form);
  return answer.ok
    ? ({ ok: true, id: answer.data.id } as const)
    : ({ ok: false, error: <FormError result={answer} /> } as const);
}

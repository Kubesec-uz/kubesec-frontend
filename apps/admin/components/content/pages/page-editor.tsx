"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  blocksWithIssues,
  BlockListEditor,
  checkPage,
  ContentPreview,
  fromEditor,
  issuesFromPointers,
  LIMITS,
  PAGE_TYPES,
  problemOf,
  toEditor,
  type EditorBlock,
  type Issue,
} from "@kubesec/content-editor";
import { Badge, Button, DataTable, Field, Input, SaveStatus, Textarea } from "@kubesec/ui";
import { useMessages, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ConfirmDialog } from "@/components/forms/ask-dialog";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { Panel } from "@/components/panel";
import type { Locale } from "@/i18n/config";
import {
  discardPageDraft,
  publishPage,
  restorePageRevision,
  savePageDraft,
  uploadMedia,
} from "@/lib/actions/pages";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { pageStateTone } from "@/lib/tones";

type Revision = Schemas["PageRevision"];
type RevisionRow = {
  id: string;
  number: number;
  state: Schemas["PageRevisionState"];
  /** Already written in the admin's language. */
  publishedAt: string;
};
type Form = { title: string; description: string; blocks: EditorBlock[] };
type Doing = "save" | "publish" | "discard" | "restore";

/** Where the admin app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

/** Sends an image through the Server Action; a refusal is worded as every form error is. */
export async function uploadImage(file: File) {
  const form = new FormData();
  form.set("file", file);
  const answer = await uploadMedia(form);
  return answer.ok
    ? ({ ok: true, id: answer.data.id } as const)
    : ({ ok: false, error: <FormError result={answer} /> } as const);
}

/** What the form starts with: the draft, else what is published, else nothing. */
const formOf = (revision: Revision | null, generation: number): Form => ({
  title: revision?.title ?? "",
  description: revision?.description ?? "",
  // The keys change with every reset, so the fields of an old block are never reused.
  blocks: toEditor(revision?.blocks ?? [], (index) => `g${generation}b${index}`),
});

/**
 * The editor of one page in one language: title and description, the blocks, the preview and
 * the publishing history. "Save draft" keeps the text for later; readers get it only after
 * "Publish", which asks first. Restoring an earlier revision copies it into the draft.
 */
export function PageEditor({
  slug,
  locale,
  draft,
  published,
  revisions,
  viewedId,
}: {
  slug: string;
  locale: Locale;
  draft: Revision | null;
  published: Revision | null;
  revisions: RevisionRow[];
  /** The revision shown under the history (`?revision=`), for its row's mark. */
  viewedId: string | null;
}) {
  const t = useTranslations("pages");
  const tf = useTranslations("form");
  // The block editor is a package without texts of its own: it gets this app's.
  const messages = useMessages().pages;
  const router = useRouter();
  const [generation, setGeneration] = useState(0);
  const [form, setForm] = useState(() => formOf(draft ?? published, 0));
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [asking, setAsking] = useState<"publish" | "discard" | null>(null);
  const [restoring, setRestoring] = useState<RevisionRow | null>(null);
  const [pending, startTransition] = useTransition();

  const edit = (changed: Partial<Form>) => {
    setForm((old) => ({ ...old, ...changed }));
    setDirty(true);
    setDone(null);
  };
  const reset = (revision: Revision | null) => {
    setGeneration(generation + 1);
    setForm(formOf(revision, generation + 1));
    setDirty(false);
    setIssues([]);
  };
  const content = (): Schemas["PageContent"] => ({
    title: form.title.trim(),
    description: form.description.trim(),
    blocks: fromEditor(form.blocks),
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
        startTransition(() => {
          if (answer.ok) {
            setDone(after(answer.data));
          } else {
            setResult(answer);
            setIssues(issuesFromPointers(answer.fields ?? []));
          }
          resolve(answer);
        });
      });
    });

  /** The form's own check; false (and the fields marked) when something is wrong. */
  const valid = () => {
    const found = checkPage(form);
    setIssues(found);
    setResult(null);
    setDone(null);
    return found.length === 0;
  };

  const save = () => {
    if (!valid()) return;
    void run(
      "save",
      () => savePageDraft(slug, locale, content()),
      () => {
        setDirty(false);
        return t("editor.saved");
      },
    );
  };

  const publish = () =>
    run(
      "publish",
      () => publishPage(slug, locale, dirty || !draft ? content() : null),
      (live) => {
        reset(live);
        return t("editor.published");
      },
    );

  const pageProblem = (field: string) => {
    const problem = problemOf(issues, null, field);
    return problem ? t(`problems.${problem}`) : undefined;
  };
  const marked = blocksWithIssues(issues);
  const busy = (what: Doing) =>
    pending && doing === what ? { loading: true } : { loading: false, disabled: pending };

  return (
    <>
      <form
        className="flex flex-col gap-[22px]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          // A dialog's own form (deleting a block) reaches here through React's tree.
          if (event.target !== event.currentTarget) return;
          save();
        }}
      >
        <Panel id="page-fields" title={t("editor.meta")}>
          <Field
            label={t("editor.pageTitle")}
            hint={t("editor.pageTitleHint")}
            error={pageProblem("title")}
          >
            <Input
              lang={locale}
              size="md"
              required
              aria-required
              maxLength={LIMITS.pageTitle}
              value={form.title}
              onChange={(event) => edit({ title: event.target.value })}
            />
          </Field>
          <Field
            label={t("editor.description")}
            hint={t("editor.descriptionHint")}
            error={pageProblem("description")}
          >
            <Textarea
              lang={locale}
              rows={2}
              maxLength={LIMITS.pageDescription}
              value={form.description}
              onChange={(event) => edit({ description: event.target.value })}
            />
          </Field>
        </Panel>

        <BlockListEditor
          blocks={form.blocks}
          onChange={(blocks) => edit({ blocks })}
          tools={{
            messages,
            lang: locale,
            mediaUrl,
            upload: uploadImage,
            issues,
            types: PAGE_TYPES,
            maxBlocks: LIMITS.blocks,
          }}
        />

        <div className="flex flex-col gap-3">
          {issues.length > 0 ? (
            <div role="alert" className="text-14 text-danger flex flex-col gap-1">
              <span>{t("editor.fix")}</span>
              {marked.length > 0 ? (
                <span>
                  {t("editor.fixBlocks", { blocks: marked.map((index) => index + 1).join(", ") })}
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" {...outlineButton} {...busy("save")}>
              {t("editor.saveDraft")}
            </Button>
            <Button
              type="button"
              size="lg"
              {...busy("publish")}
              onClick={() => {
                if (!valid()) return;
                if (!draft && !dirty) {
                  setResult({ ok: false, error: "conflict", code: "no-draft" });
                  return;
                }
                setAsking("publish");
              }}
            >
              {t("editor.publish")}
            </Button>
            {draft ? (
              <Button
                type="button"
                variant="danger-outline"
                size="lg"
                {...busy("discard")}
                onClick={() => setAsking("discard")}
              >
                {t("editor.discard")}
              </Button>
            ) : null}
          </div>
          <SaveStatus
            className="empty:hidden"
            saving={pending}
            savingLabel={tf("saving")}
            saved={done !== null}
            savedLabel={done ?? ""}
          />
          <FormError result={result} />
        </div>
      </form>

      <ContentPreview blocks={form.blocks} lang={locale} mediaUrl={mediaUrl} messages={messages} />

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
                  <Badge tone={pageStateTone[row.state]} className={cellBadge}>
                    {t(`state.${row.state}`)}
                  </Badge>
                ),
              },
              { key: "publishedAt", header: t("history.date"), className: bodyCell },
              {
                key: "actions",
                header: t("history.actions"),
                cell: (row) => (
                  <span className="flex flex-wrap items-center gap-3">
                    <Link
                      href={routes.pageRevision(slug, locale, row.id)}
                      aria-label={t("history.viewName", { number: row.number })}
                      aria-current={row.id === viewedId ? "true" : undefined}
                      className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
                    >
                      {t("history.view")}
                    </Link>
                    <button
                      type="button"
                      disabled={pending}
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

      <ConfirmDialog
        open={asking === "publish"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("editor.publishConfirm.title")}
        text={t("editor.publishConfirm.text")}
        action={t("editor.publishConfirm.action")}
        run={async () => {
          await publish();
          // How it went is said under the form's buttons, where the marked fields are.
          return { ok: true, data: null };
        }}
      />
      <ConfirmDialog
        open={asking === "discard"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("editor.discardConfirm.title")}
        text={t("editor.discardConfirm.text")}
        action={t("editor.discardConfirm.action")}
        run={async () => {
          await run(
            "discard",
            () => discardPageDraft(slug, locale),
            () => {
              reset(published);
              return t("editor.discarded");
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
            () => restorePageRevision(slug, locale, row.id),
            (restored) => {
              reset(restored);
              return t("editor.restored", { number: row.number });
            },
          );
          // Back to the form, without the revision that was being looked at.
          if (answer.ok) router.replace(routes.page(slug, locale), { scroll: false });
          return { ok: true, data: null };
        }}
      />
      <UnsavedGuard dirty={dirty} />
    </>
  );
}

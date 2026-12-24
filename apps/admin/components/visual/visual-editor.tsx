"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, cn, DataTable, SaveStatus, Textarea } from "@kubesec/ui";
import { LANGUAGES, missingTexts, type Language, type VisualData } from "@kubesec/visual-lesson";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { ConfirmDialog, ReasonDialog } from "@/components/forms/ask-dialog";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { Panel } from "@/components/panel";
import { localeNames } from "@/i18n/config";
import {
  discardVisualDraft,
  exportVisual,
  publishVisual,
  reloadVisual,
  restoreVisualRevision,
  returnVisual,
  saveVisualDraft,
  submitVisual,
  validateVisual,
} from "@/lib/actions/visual";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";
import { bodyCell, cellBadge, primaryCell } from "@/lib/table";
import { visualStateTone } from "@/lib/tones";
import {
  emptyDocument,
  forSaving,
  inDocument,
  placeOf,
  record,
  redo,
  startHistory,
  undo,
  type Problem,
} from "@/lib/visual";
import type { CanvasMode, Selection } from "./visual-canvas";
import type { Tools } from "./visual-fields";
import { VisualError } from "./visual-error";
import { VisualMeta } from "./visual-meta";
import { VisualPreview } from "./visual-preview";
import { VisualSceneEditor } from "./visual-scene";
import { VisualSteps } from "./visual-steps";

type Revision = Schemas["VisualRevision"];
type RevisionRow = {
  id: string;
  number: number;
  state: Schemas["VisualRevisionState"];
  /** Already written in the admin's language. */
  publishedAt: string;
};
type Doing =
  "save" | "validate" | "submit" | "return" | "publish" | "discard" | "restore" | "export";
/** What the editor knows of the working copy on the server. */
type Base = {
  updatedAt: string | null;
  state: "draft" | "submitted" | null;
  languages: Schemas["VisualLanguages"] | null;
  note: string | null;
};

// The document of the API and of the lesson package are one format, typed in two places.
const toApi = (data: VisualData) => data as unknown as Schemas["VisualData"];
const fromApi = (data: Schemas["VisualData"]) => data as unknown as VisualData;

const baseOf = (working: Revision | null): Base => ({
  updatedAt: working?.updatedAt ?? null,
  state:
    working && (working.state === "draft" || working.state === "submitted") ? working.state : null,
  languages: working?.languages ?? null,
  note: working?.reviewNote ?? null,
});

/**
 * The editor of a visual lesson: one document in three languages. The scene is arranged on a
 * flat grid, the steps say what it shows, and the preview draws the result with the player
 * readers get. Every change is a new document in the history, so Ctrl+Z (and the button) takes
 * back anything: a moved node, a deleted step, a typed word.
 *
 * "Save draft" sends the document with the time of the working copy the editor loaded: when
 * somebody saved in between, the API refuses (`stale-draft`) and the editor asks what to do.
 * The API's problems are shown at their fields (JSON pointers) and as a list that leads there.
 */
export function VisualEditor({
  id,
  slug,
  working,
  published,
  revisions,
  viewedId,
}: {
  id: string;
  slug: string;
  working: Revision | null;
  published: Revision | null;
  revisions: RevisionRow[];
  /** The revision shown under the history (`?revision=`), for its row's mark. */
  viewedId: string | null;
}) {
  const t = useTranslations("visuals.editor");
  const th = useTranslations("visuals.history");
  const tl = useTranslations("translations.languages");
  const tf = useTranslations("form");
  const router = useRouter();
  const [history, setHistory] = useState(() =>
    startHistory(fromApi((working ?? published)?.data ?? toApi(emptyDocument()))),
  );
  /** The document as the server has it: the editor is dirty while it shows another. */
  const [saved, setSaved] = useState<VisualData | null>(() =>
    working || published ? history.present : null,
  );
  const [base, setBase] = useState(() => baseOf(working));
  const [language, setLanguage] = useState<Language>("uz");
  const [rawStep, setStep] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<CanvasMode>("arrange");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doing, setDoing] = useState<Doing | null>(null);
  const [stale, setStale] = useState(false);
  const [said, setSaid] = useState("");
  const [exported, setExported] = useState<Schemas["VisualExport"] | null>(null);
  const [asking, setAsking] = useState<"publish" | "discard" | "return" | null>(null);
  const [restoring, setRestoring] = useState<RevisionRow | null>(null);

  const data = history.present;
  const dirty = data !== saved;
  const stepIndex = Math.min(rawStep, Math.max(0, data.steps.length - 1));
  const missingOf = (item: Language) =>
    dirty || !base.languages ? missingTexts(data, item) : base.languages[item].missing;
  const missing = missingOf(language);

  const edit: Tools["edit"] = (change, tag) => {
    const at = Date.now();
    setHistory((old) => record(old, change(old.present), tag ?? null, at));
    setDone(null);
  };
  const tools: Tools = { data, language, problems, missing, edit };

  const reset = (revision: Revision | null, fallback: Revision | null = null) => {
    const next = fromApi((revision ?? fallback)?.data ?? toApi(emptyDocument()));
    setHistory(startHistory(next));
    setSaved(revision || fallback ? next : null);
    setBase(baseOf(revision));
    setProblems([]);
    setSelection(null);
    setStale(false);
  };

  const begin = (what: Doing) => {
    setDoing(what);
    setResult(null);
    setDone(null);
    setExported(null);
  };

  /** The problems of a refused document, with the API's text for each. */
  const explain = async (sent: VisualData, answer: ActionResult & { ok: false }) => {
    const fields = answer.fields ?? [];
    if (fields.length === 0) return;
    const checked = await validateVisual(toApi(sent));
    const known = checked.ok ? checked.data.errors : [];
    const texts = new Map(known.map((problem) => [problem.field, problem]));
    setProblems(
      [...new Set([...fields, ...known.map((problem) => problem.field)])].map((field) => ({
        field: inDocument(field),
        code: texts.get(field)?.code ?? "invalid",
        message: texts.get(field)?.message ?? t("problems.invalid"),
      })),
    );
  };

  /** Saves the document; `null` when it was refused. */
  const store = async (over?: string | null): Promise<Revision | null> => {
    const snapshot = data;
    const sent = forSaving(snapshot);
    const answer = await saveVisualDraft(
      id,
      toApi(sent),
      over === undefined ? base.updatedAt : over,
    );
    if (answer.ok) {
      setSaved(snapshot);
      setBase(baseOf(answer.data));
      setProblems([]);
      setStale(false);
      return answer.data;
    }
    if (answer.code === "stale-draft") setStale(true);
    else setResult(answer);
    await explain(sent, answer);
    return null;
  };

  const save = async () => {
    begin("save");
    if (await store()) setDone(t("saved"));
    setDoing(null);
  };

  const validate = async () => {
    begin("validate");
    const answer = await validateVisual(toApi(forSaving(data)));
    if (answer.ok) {
      setProblems(
        answer.data.errors.map((problem) => ({ ...problem, field: inDocument(problem.field) })),
      );
      if (answer.data.valid) setDone(t("valid"));
    } else {
      setResult(answer);
    }
    setDoing(null);
  };

  /** Saves first when the form has changes, then runs a change of the working copy's state. */
  const move = async (
    what: Doing,
    action: () => Promise<ActionResult<Revision>>,
    after: (revision: Revision) => string,
  ) => {
    begin(what);
    if ((dirty || base.updatedAt === null) && !(await store())) {
      setDoing(null);
      return;
    }
    const answer = await action();
    if (answer.ok) {
      setDone(after(answer.data));
    } else {
      setResult(answer);
      await explain(forSaving(data), answer);
    }
    setDoing(null);
  };

  const submit = () =>
    move(
      "submit",
      () => submitVisual(id),
      (revision) => {
        setBase(baseOf(revision));
        return t("submitted");
      },
    );

  const publish = () =>
    move(
      "publish",
      () => publishVisual(id),
      () => {
        // What was the working copy is what readers get now; there is no working copy.
        setBase(baseOf(null));
        return t("published");
      },
    );

  const takeBack = async (note: string): Promise<ActionResult> => {
    begin("return");
    const answer = await returnVisual(id, note);
    if (answer.ok) {
      setBase(baseOf(answer.data));
      setDone(t("returned"));
    }
    setDoing(null);
    return answer;
  };

  const discard = async () => {
    begin("discard");
    const answer = await discardVisualDraft(id);
    if (answer.ok) {
      reset(null, published);
      setDone(t("discarded"));
    } else {
      setResult(answer);
    }
    setDoing(null);
  };

  const restore = async (row: RevisionRow) => {
    begin("restore");
    const answer = await restoreVisualRevision(id, row.id);
    if (answer.ok) {
      reset(answer.data);
      setDone(t("restored", { number: row.number }));
      router.replace(routes.visualLesson(id), { scroll: false });
    } else {
      setResult(answer);
    }
    setDoing(null);
  };

  const download = async (format: Schemas["VisualFormat"]) => {
    begin("export");
    const answer = await exportVisual(id, format);
    if (answer.ok) setExported(answer.data);
    else setResult(answer);
    setDoing(null);
  };

  /** After `stale-draft`: the copy on the server replaces the form, or the form replaces it. */
  const resolveStale = async (keep: "theirs" | "mine") => {
    begin("save");
    const answer = await reloadVisual(id);
    if (!answer.ok) {
      setResult(answer);
    } else if (keep === "theirs") {
      reset(answer.data.working ?? null, answer.data.published ?? null);
      setDone(t("stale.loaded"));
    } else if (await store(answer.data.working?.updatedAt ?? null)) {
      setDone(t("saved"));
    }
    setDoing(null);
  };

  const keys = (event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "z") {
      event.preventDefault();
      setHistory(event.shiftKey ? redo : undo);
    } else if (key === "y") {
      event.preventDefault();
      setHistory(redo);
    }
  };

  /** Opens the part of the editor a problem lies in, and its field when there is one. */
  const show = (pointer: string) => {
    const place = placeOf(pointer);
    let panel = "visual-meta";
    if (place.area === "step") {
      setStep(place.index);
      panel = "visual-steps";
    } else if (place.area === "scene") {
      panel = "visual-scene";
      setMode("arrange");
      const list =
        place.kind === "node"
          ? data.scene.nodes
          : place.kind === "group"
            ? (data.scene.groups ?? [])
            : place.kind === "link"
              ? (data.scene.links ?? [])
              : [];
      const item = place.index === null ? undefined : list[place.index];
      if (item && place.kind !== "grid") setSelection({ type: place.kind, id: item.id });
    }
    const written = LANGUAGES.find((item) => pointer.endsWith(`/${item}`));
    if (written) setLanguage(written);
    const field = pointer.replace(/\/(uz|ru|en)$/, "");
    // Once the chosen step or element is drawn.
    setTimeout(() => {
      const target =
        document.querySelector<HTMLElement>(`[data-field="${CSS.escape(field)}"]`) ??
        document.getElementById(panel);
      target?.scrollIntoView({ block: "center" });
      target?.focus({ preventScroll: true });
    }, 50);
  };

  const busy = (what: Doing) =>
    doing === what ? { loading: true } : { loading: false, disabled: doing !== null };
  const state = base.state ?? (published ? "published" : "missing");

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Ctrl+Z from anywhere in the editor
    <div
      className="flex flex-col gap-[22px]"
      data-visual-editor={slug}
      data-busy={doing ?? undefined}
      onKeyDown={keys}
    >
      <div className="flex flex-col gap-3" data-toolbar>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone={visualStateTone[state]} data-testid="visual-state">
            {t(`state.${state}`)}
          </Badge>
          <span className="text-14 text-muted" data-testid="visual-status">
            {published
              ? t(base.state ? "status.publishedWorking" : "status.published", {
                  number: published.number ?? 0,
                })
              : t(base.state ? "status.working" : "status.nothing")}
          </span>
          {dirty ? (
            <span className="text-14 text-warning" data-testid="visual-dirty">
              {t("unsaved")}
            </span>
          ) : null}
        </div>
        {base.note ? (
          <p
            role="note"
            className="border-warning text-14 text-body m-0 rounded-md border px-3.5 py-2.5"
          >
            <span className="text-warning font-semibold">{t("reviewNote")}</span> {base.note}
          </p>
        ) : null}
        <div role="group" aria-label={t("languages")} className="flex flex-wrap gap-2">
          {LANGUAGES.map((item) => {
            const count = missingOf(item).length;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={language === item}
                data-language={item}
                onClick={() => setLanguage(item)}
                className={cn(
                  "touch-target text-14 flex items-center gap-2 rounded-full border px-3.5 py-1.5",
                  language === item
                    ? "border-accent bg-accent/10 text-fg"
                    : "border-line-strong text-body hover:border-line-stronger bg-transparent",
                )}
              >
                <span lang={item}>{localeNames[item]}</span>
                {count > 0 ? (
                  <span className="text-12 text-warning" data-missing-count={count}>
                    {t("missingCount", { count })}
                  </span>
                ) : (
                  <span className="text-12 text-green-light">{t("complete")}</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={history.past.length === 0}
            onClick={() => setHistory(undo)}
          >
            {t("undo")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={history.future.length === 0}
            onClick={() => setHistory(redo)}
          >
            {t("redo")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            {...busy("validate")}
            onClick={validate}
          >
            {t("validate")}
          </Button>
          <Button type="button" size="md" {...busy("save")} onClick={save}>
            {t("saveDraft")}
          </Button>
          {base.state === "submitted" ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="md"
                {...busy("return")}
                onClick={() => setAsking("return")}
              >
                {t("return")}
              </Button>
              <Button
                type="button"
                size="md"
                {...busy("publish")}
                onClick={() => setAsking("publish")}
              >
                {t("publish")}
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" size="md" {...busy("submit")} onClick={submit}>
              {t("submit")}
            </Button>
          )}
          {base.state ? (
            <Button
              type="button"
              variant="danger-outline"
              size="md"
              {...busy("discard")}
              onClick={() => setAsking("discard")}
            >
              {t("discard")}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="md"
            {...busy("export")}
            onClick={() => download("yaml")}
          >
            {t("exportYaml")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            {...busy("export")}
            onClick={() => download("json")}
          >
            {t("exportJson")}
          </Button>
        </div>
        <p className="text-13 text-subtle m-0">{t("keys")}</p>
        <SaveStatus
          className="empty:hidden"
          saving={doing !== null}
          savingLabel={tf("saving")}
          saved={done !== null}
          savedLabel={done ?? ""}
        />
        <VisualError result={result} />
        {stale ? (
          <div
            role="alert"
            data-stale
            className="border-warning text-14 text-body flex flex-col gap-2.5 rounded-md border px-3.5 py-3"
          >
            <span>{t("stale.text")}</span>
            <span className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={doing !== null}
                onClick={() => resolveStale("theirs")}
              >
                {t("stale.theirs")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={doing !== null}
                onClick={() => resolveStale("mine")}
              >
                {t("stale.mine")}
              </Button>
            </span>
          </div>
        ) : null}
        {problems.length > 0 ? (
          <div role="alert" data-problems className="text-14 text-danger flex flex-col gap-1.5">
            <span>{t("problems.title", { count: problems.length })}</span>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {problems.map((problem) => (
                <li key={`${problem.field}:${problem.code}`}>
                  <button
                    type="button"
                    data-problem={problem.field}
                    onClick={() => show(problem.field)}
                    className="touch-target text-danger border-0 bg-transparent p-0 text-left underline underline-offset-2"
                  >
                    <span className="text-13 font-mono">{problem.field || "/"}</span>
                    {": "}
                    {problem.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <span role="status" className="visually-hidden" data-said>
          {said}
        </span>
      </div>

      {exported ? (
        <Panel
          id="visual-export"
          title={t("export.title", { format: exported.format.toUpperCase() })}
        >
          {dirty ? <p className="text-13 text-warning m-0">{t("export.dirty")}</p> : null}
          <Textarea
            readOnly
            rows={12}
            spellCheck={false}
            aria-label={t("export.source")}
            data-export={exported.format}
            className="text-13 font-mono whitespace-pre"
            value={exported.source}
          />
          <div className="flex flex-wrap gap-2.5">
            <Button asChild {...outlineButton}>
              <a
                download={`${exported.slug}.${exported.format}`}
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(exported.source)}`}
              >
                {t("export.download")}
              </a>
            </Button>
            <Button type="button" {...outlineButton} onClick={() => setExported(null)}>
              {t("export.close")}
            </Button>
          </div>
        </Panel>
      ) : null}

      <VisualMeta tools={tools} />
      <VisualSceneEditor
        tools={tools}
        selection={selection}
        onSelect={setSelection}
        mode={mode}
        onMode={setMode}
        stepIndex={stepIndex}
        say={setSaid}
      />
      <VisualSteps tools={tools} index={stepIndex} onIndex={setStep} say={setSaid} />

      <Panel id="visual-preview" title={t("preview", { language: tl(language) })}>
        <p className="text-13 text-subtle m-0">{t("previewHint")}</p>
        <div className="border-line-strong bg-base rounded-lg border p-3 sm:p-5" data-preview>
          <VisualPreview slug={slug} data={data} language={language} step={stepIndex} />
        </div>
      </Panel>

      <Panel id="history" title={th("title")}>
        {revisions.length === 0 ? (
          <p className="text-14 text-muted m-0">{th("empty")}</p>
        ) : (
          <DataTable
            caption={th("table")}
            minWidth={620}
            rows={revisions}
            rowKey={(row) => row.id}
            columns={[
              {
                key: "number",
                header: th("number"),
                className: primaryCell,
                cell: (row) => th("revision", { number: row.number }),
              },
              {
                key: "state",
                header: th("state"),
                cell: (row) => (
                  <Badge tone={visualStateTone[row.state]} className={cellBadge}>
                    {t(`state.${row.state}`)}
                  </Badge>
                ),
              },
              { key: "publishedAt", header: th("date"), className: bodyCell },
              {
                key: "actions",
                header: th("actions"),
                cell: (row) => (
                  <span className="flex flex-wrap items-center gap-3">
                    <Link
                      href={routes.visualRevision(id, row.id)}
                      aria-label={th("viewName", { number: row.number })}
                      aria-current={row.id === viewedId ? "true" : undefined}
                      className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
                    >
                      {th("view")}
                    </Link>
                    <button
                      type="button"
                      disabled={doing !== null}
                      aria-label={th("restoreName", { number: row.number })}
                      onClick={() => setRestoring(row)}
                      className="text-accent hover:text-accent-hover touch-target border-0 bg-transparent p-0 underline underline-offset-2 disabled:opacity-50"
                    >
                      {th("restore")}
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
        title={t("publishConfirm.title")}
        text={t("publishConfirm.text")}
        action={t("publishConfirm.action")}
        run={async () => {
          await publish();
          // How it went is said under the buttons, where the problems are listed.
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
          await discard();
          return { ok: true, data: null };
        }}
      />
      <ReasonDialog
        open={asking === "return"}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
        title={t("returnConfirm.title")}
        text={t("returnConfirm.text")}
        action={t("returnConfirm.action")}
        run={takeBack}
      />
      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => (open ? undefined : setRestoring(null))}
        title={th("restoreConfirm.title", { number: restoring?.number ?? 0 })}
        text={th("restoreConfirm.text")}
        action={th("restoreConfirm.action")}
        run={async () => {
          if (restoring) await restore(restoring);
          return { ok: true, data: null };
        }}
      />
      <UnsavedGuard dirty={dirty} />
    </div>
  );
}

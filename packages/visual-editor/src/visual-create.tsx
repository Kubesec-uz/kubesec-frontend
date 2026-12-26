"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input, Textarea } from "@kubesec/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useParts, useTexts, VisualEditorProvider, type VisualEditorParts } from "./context";
import type { VisualEditorMessages } from "./messages";
import { VisualError } from "./visual-error";

type Detail = Schemas["VisualDetail"];
type Open = (id: string) => string;

export type VisualCreateProps = {
  /** Makes a visual lesson with this slug. */
  create: (slug: string) => Promise<ActionResult<Detail>>;
  /** Staff: reads an exported file. Without it the import form is not drawn at all. */
  importFile?: (source: string) => Promise<ActionResult<Detail>>;
  /** The address of the editor of a visual lesson, opened after it is made. */
  lessonHref: Open;
  texts: VisualEditorMessages;
  parts: VisualEditorParts;
};

/** The forms that make a visual lesson: by a slug and, where the app may, from a file. */
export function VisualCreate({ create, importFile, lessonHref, texts, parts }: VisualCreateProps) {
  return (
    <VisualEditorProvider texts={texts} parts={parts}>
      <CreateForm create={create} lessonHref={lessonHref} />
      {importFile ? <ImportForm importFile={importFile} lessonHref={lessonHref} /> : null}
    </VisualEditorProvider>
  );
}

/** A new visual lesson: its slug, which never changes afterwards. The editor opens next. */
function CreateForm({ create, lessonHref }: Pick<VisualCreateProps, "create" | "lessonHref">) {
  const t = useTexts("create");
  const { Panel } = useParts();
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <Panel id="visual-create" title={t("title")}>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setResult(null);
          const answer = await create(slug.trim());
          if (answer.ok) router.push(lessonHref(answer.data.id));
          else setResult(answer);
          setPending(false);
        }}
      >
        <Field label={t("slug")} hint={t("slugHint")} className="min-w-0 flex-1 basis-72">
          <Input
            size="md"
            name="slug"
            required
            aria-required
            minLength={2}
            maxLength={60}
            pattern="[a-z][a-z0-9\-]*"
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" loading={pending}>
          {t("action")}
        </Button>
      </form>
      <VisualError result={result} />
    </Panel>
  );
}

/**
 * A visual lesson from a file: YAML or JSON as "Export" writes it (`slug` and `data`). A slug
 * that exists gets the file as its new draft; nothing is published by an import.
 */
function ImportForm({
  importFile,
  lessonHref,
}: {
  importFile: NonNullable<VisualCreateProps["importFile"]>;
  lessonHref: Open;
}) {
  const t = useTexts("import");
  const { Panel } = useParts();
  const router = useRouter();
  const [source, setSource] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <Panel id="visual-import" title={t("title")}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setResult(null);
          const answer = await importFile(source);
          if (answer.ok) router.push(lessonHref(answer.data.id));
          else setResult(answer);
          setPending(false);
        }}
      >
        <Field label={t("file")} hint={t("fileHint")}>
          <input
            type="file"
            accept=".yaml,.yml,.json,application/json,text/yaml"
            className="text-14 text-body"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (file) setSource(await file.text());
            }}
          />
        </Field>
        <Field label={t("source")}>
          <Textarea
            rows={8}
            required
            aria-required
            spellCheck={false}
            className="text-13 font-mono whitespace-pre"
            value={source}
            onChange={(event) => setSource(event.target.value)}
          />
        </Field>
        <div>
          <Button type="submit" variant="outline" size="lg" loading={pending}>
            {t("action")}
          </Button>
        </div>
      </form>
      <VisualError result={result} />
    </Panel>
  );
}

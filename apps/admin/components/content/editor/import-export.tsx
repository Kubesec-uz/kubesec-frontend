"use client";

import { Button, Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { Panel } from "@/components/panel";
import type { Locale } from "@/i18n/config";
import { importContent, type ImportFailure } from "@/lib/actions/content";
import { outlineButton } from "@/lib/buttons";
import type { ContentKind, Revision } from "@/lib/content";

/** A Markdown file is text; larger than this it is not one of ours (the API takes 400 KiB of blocks). */
const FILE_MAX_BYTES = 1024 * 1024;

/**
 * Markdown with front matter (step 21 contract, 5): the saved text as a file to download, and a
 * file or pasted text read into the working copy. An import never publishes; what the parser
 * refuses is listed with its line numbers, as the API words it.
 */
export function ImportExport({
  kind,
  id,
  locale,
  exportHref,
  canExport,
  disabled,
  onImported,
}: {
  kind: ContentKind;
  id: string;
  locale: Locale;
  exportHref: string;
  /** Nothing is stored in this language yet: there is nothing to download. */
  canExport: boolean;
  disabled: boolean;
  onImported: (revision: Revision) => void;
}) {
  const t = useTranslations("contentEditor.transfer");
  const [source, setSource] = useState("");
  const [failure, setFailure] = useState<ImportFailure | null>(null);
  const [tooLarge, setTooLarge] = useState(false);
  const [pending, startTransition] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  const read = async (chosen: File | undefined) => {
    if (!chosen) return;
    setFailure(null);
    setTooLarge(chosen.size > FILE_MAX_BYTES);
    if (chosen.size > FILE_MAX_BYTES) return;
    setSource(await chosen.text());
  };

  const send = () => {
    setFailure(null);
    startTransition(async () => {
      const answer = await importContent(kind, id, locale, source);
      startTransition(() => {
        if (answer.ok) {
          setSource("");
          onImported(answer.data);
        } else {
          setFailure(answer);
        }
      });
    });
  };

  return (
    <Panel id="transfer" title={t("title")}>
      <p className="text-14 text-muted m-0">{t("text")}</p>
      <div className="flex flex-wrap items-center gap-2.5">
        {canExport ? (
          <Button asChild {...outlineButton}>
            {/* A file from a route handler: a plain link, so the browser downloads it. */}
            <a href={exportHref} download>
              {t("export")}
            </a>
          </Button>
        ) : (
          <span className="text-14 text-muted">{t("nothing")}</span>
        )}
        <input
          ref={file}
          type="file"
          accept=".md,.markdown,text/markdown,text/plain"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void read(event.target.files?.[0]);
            // The same file can be chosen again after it was corrected.
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          {...outlineButton}
          disabled={disabled || pending}
          onClick={() => file.current?.click()}
        >
          {t("chooseFile")}
        </Button>
      </div>
      <Field label={t("source")} hint={t("sourceHint")}>
        <Textarea
          rows={6}
          wrap="off"
          spellCheck={false}
          autoCapitalize="none"
          value={source}
          onChange={(event) => setSource(event.target.value)}
          className="font-mono whitespace-pre"
        />
      </Field>
      <Button
        type="button"
        {...outlineButton}
        className="self-start px-[22px]"
        loading={pending}
        disabled={disabled || source.trim() === ""}
        onClick={send}
      >
        {t("import")}
      </Button>
      {tooLarge ? (
        <span role="alert" className="text-13 text-danger">
          {t("tooLarge")}
        </span>
      ) : null}
      {failure && failure.lines.length > 0 ? (
        <div role="alert" data-testid="import-errors" className="flex flex-col gap-1.5">
          <span className="text-14 text-danger">{t("failed")}</span>
          <ul className="text-13 text-body m-0 flex list-disc flex-col gap-1 pl-5 font-mono">
            {failure.lines.map((line, i) => (
              <li key={i} className="wrap-anywhere">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <FormError result={failure} />
      )}
    </Panel>
  );
}

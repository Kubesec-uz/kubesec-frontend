"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, cn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { defaultLocale, type Locale } from "@/i18n/config";
import { createTemplate, saveTemplate, validateTemplate } from "@/lib/actions/labs";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";

type Validation = Schemas["TemplateValidation"];

/** Monospace lines of the editor, px: the gutter's numbers sit on the textarea's lines. */
const LINE = 22;

/**
 * AdminLabTemplateNew.dc.html as a YAML editor: the template is YAML (D-120), so the editor shows
 * it as it is stored, with line numbers. "Tekshirish" asks the API's validator; each error says
 * its line and column and moves the cursor there. Saving validates first and saves only valid
 * YAML: a new template (version 1, draft), or the next version of this one.
 */
export function TemplateEditor({
  templateId,
  source,
  lang = defaultLocale,
}: {
  /** Absent for a new template. */
  templateId?: string;
  source: string;
  /** The language of the lab's texts in the YAML (user content, D-19.23): Uzbek until phase 2. */
  lang?: Locale;
}) {
  const t = useTranslations("labTemplate");
  const [text, setText] = useState(source);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState<"validate" | "save" | null>(null);
  const [pending, startTransition] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const latest = useRef(source);
  const ids = { editor: useId(), result: useId() };

  const lines = text.split("\n");
  const errorLines = new Set(validation?.errors.map((error) => error.line ?? 0));

  const check = async (): Promise<Validation | null> => {
    const sent = text;
    const result = await validateTemplate(sent);
    // Edited meanwhile: the answer is about text that is gone.
    if (latest.current !== sent) return null;
    if (!result.ok) {
      setFailure(result);
      return null;
    }
    setValidation(result.data);
    return result.data;
  };
  const run = (what: "validate" | "save") => {
    setFailure(null);
    setValidation(null);
    setBusy(what);
    startTransition(async () => {
      const checked = await check();
      if (what === "save" && checked?.valid) {
        const result = templateId
          ? await saveTemplate(templateId, text)
          : await createTemplate(text);
        // Only failures come back: a saved template opens its own page.
        if (!result.ok) setFailure(result);
      }
      setBusy(null);
    });
  };
  const goTo = (line: number) => {
    const target = area.current;
    if (!target) return;
    const start = lines.slice(0, line - 1).reduce((sum, item) => sum + item.length + 1, 0);
    target.focus();
    target.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    target.scrollTop = Math.max(0, (line - 3) * LINE);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.editor} className="text-14 text-body">
          {t("source")}
        </label>
        <div className="border-line-strong bg-code focus-within:border-accent flex h-[480px] overflow-hidden rounded-md border">
          <div
            ref={gutter}
            aria-hidden="true"
            className="text-13 text-subtle border-line w-12 shrink-0 overflow-hidden border-r py-3 pr-2 text-right font-mono select-none"
          >
            {lines.map((_, i) => (
              <div
                key={i}
                style={{ height: LINE, lineHeight: `${LINE}px` }}
                className={cn(errorLines.has(i + 1) && "text-danger font-bold")}
              >
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            ref={area}
            id={ids.editor}
            lang={lang}
            value={text}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            aria-describedby={ids.result}
            aria-invalid={validation ? !validation.valid : undefined}
            onChange={(event) => {
              setText(event.target.value);
              latest.current = event.target.value;
              setValidation(null);
            }}
            onScroll={(event) => {
              if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop;
            }}
            style={{ lineHeight: `${LINE}px` }}
            className="text-13 text-body min-w-0 flex-1 resize-none bg-transparent px-3 py-3 font-mono outline-none focus-visible:outline-none"
          />
        </div>
        <span className="text-13 text-subtle">{t("sourceHint")}</span>
      </div>
      <div id={ids.result} role="status" className="flex flex-col gap-2 empty:hidden">
        {validation?.valid ? (
          <span className="text-14 text-green-light">
            {t("valid", { n: validation.objects ?? 0 })}
          </span>
        ) : null}
        {validation && !validation.valid ? (
          <>
            <span className="text-14 text-danger font-medium">
              {t("invalid", { n: validation.errors.length })}
            </span>
            <ul aria-label={t("errorsTitle")} className="m-0 flex list-none flex-col gap-1.5 p-0">
              {validation.errors.map((error, i) => (
                <li
                  key={i}
                  className="border-line bg-surface text-14 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border px-3 py-2"
                >
                  {error.line ? (
                    <button
                      type="button"
                      onClick={() => goTo(error.line ?? 1)}
                      title={t("goTo", { line: error.line })}
                      className="text-accent hover:text-accent-hover min-h-11 font-mono font-semibold"
                    >
                      {error.column
                        ? t("lineColumn", { line: error.line, column: error.column })
                        : t("line", { line: error.line })}
                    </button>
                  ) : (
                    <span className="text-muted font-mono">{t("noLine")}</span>
                  )}
                  {/* The validator's text, in the language of the request (D-19.24). */}
                  <span className="text-body wrap-anywhere">{error.message}</span>
                  {error.path ? (
                    <code className="text-13 text-subtle font-mono">{error.path}</code>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <FormError result={failure} />
      <div className="flex flex-wrap gap-2.5">
        <Button asChild {...outlineButton}>
          <Link href={routes.labs}>{t("cancel")}</Link>
        </Button>
        <Button
          type="button"
          {...outlineButton}
          loading={pending && busy === "validate"}
          disabled={pending}
          onClick={() => run("validate")}
        >
          {t("validate")}
        </Button>
        <Button
          type="button"
          loading={pending && busy === "save"}
          disabled={pending}
          onClick={() => run("save")}
        >
          {templateId ? t("save") : t("create")}
        </Button>
      </div>
      <UnsavedGuard dirty={text !== source && busy !== "save"} />
    </div>
  );
}

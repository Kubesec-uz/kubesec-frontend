"use client";

import { Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useLayoutEffect, useRef } from "react";
import { applyTool, RICH_TEXT_TOOLS, type RichTextTool } from "@/lib/page-blocks";

/**
 * A rich text as plain text with a toolbar (bold, italic, code, link, lists), the way
 * <MarkdownField> edits articles. What the signs mean is in lib/page-blocks.ts; the preview shows
 * the result.
 */
export function RichTextField({
  value,
  onChange,
  lang,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  lang: string;
  error?: string;
}) {
  const t = useTranslations("pages.richText");
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  /** The selection to restore once the new text is in the field. */
  const selection = useRef<[number, number] | null>(null);

  useLayoutEffect(() => {
    if (!selection.current || !area.current) return;
    area.current.setSelectionRange(...selection.current);
    selection.current = null;
  }, [value]);

  const press = (tool: RichTextTool) => {
    const el = area.current;
    if (!el) return;
    const edit = applyTool(tool, { value, start: el.selectionStart, end: el.selectionEnd });
    selection.current = [edit.start, edit.end];
    onChange(edit.value);
    el.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        role="toolbar"
        aria-label={t("toolbar")}
        aria-controls={id}
        className="rounded-input border-line-strong bg-base flex flex-wrap gap-1.5 border p-2"
      >
        {RICH_TEXT_TOOLS.map((tool) => (
          <button
            key={tool}
            type="button"
            onClick={() => press(tool)}
            className="touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px]"
          >
            {t(`tools.${tool}`)}
          </button>
        ))}
      </div>
      <Field label={t("label")} hint={t("hint")} error={error}>
        <Textarea
          lang={lang}
          ref={area}
          id={id}
          rows={8}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("placeholder")}
          className="placeholder:text-body-alt"
        />
      </Field>
    </div>
  );
}

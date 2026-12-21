"use client";

import { Field, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useRef } from "react";
import { SOURCE_LANG } from "@/components/content";

/** What the buttons write around the selection, or before its line. Only what lib/blocks.ts reads. */
const TOOLS = {
  h2: { before: "## ", after: "", line: true },
  code: { before: "```\n", after: "\n```", line: false },
  inlineCode: { before: "`", after: "`", line: false },
  link: { before: "[", after: "](https://)", line: false },
  callout: { before: "> ", after: "", line: true },
} as const;
export type Tool = keyof typeof TOOLS;

/** A text with the toolbar of AdminContent.dc.html, reduced to the blocks that the API knows. */
export function MarkdownField({
  name,
  tools,
  rows,
  defaultValue,
}: {
  name: string;
  tools: readonly Tool[];
  rows: number;
  defaultValue?: string;
}) {
  const t = useTranslations("markdown");
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);

  const apply = (tool: Tool) => {
    const el = area.current;
    if (!el) return;
    const { before, after, line } = TOOLS[tool];
    const { selectionStart: start, selectionEnd: end, value } = el;
    if (line) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      el.setRangeText(before, lineStart, lineStart, "end");
    } else {
      el.setRangeText(`${before}${value.slice(start, end)}${after}`, start, end, "end");
    }
    el.focus();
  };

  return (
    <>
      <div
        role="toolbar"
        aria-label={t("toolbar")}
        aria-controls={id}
        className="rounded-input border-line-strong bg-base flex flex-wrap gap-1.5 border p-2"
      >
        {tools.map((tool) => (
          <button
            key={tool}
            type="button"
            onClick={() => apply(tool)}
            className="touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px]"
          >
            {t(`tools.${tool}`)}
          </button>
        ))}
      </div>
      <Field label={t("text")} hint={t("hint")}>
        <Textarea
          lang={SOURCE_LANG}
          ref={area}
          id={id}
          name={name}
          rows={rows}
          placeholder={t("placeholder")}
          defaultValue={defaultValue}
          className="placeholder:text-body-alt"
        />
      </Field>
    </>
  );
}

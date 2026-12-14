"use client";

import { Button, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { outlineButton } from "@/lib/buttons";

/** Each toolbar button wraps the selection or prefixes the line with Markdown. */
const tools = [
  { key: "bold", before: "**", after: "**" },
  { key: "italic", before: "_", after: "_" },
  { key: "h2", before: "## ", after: "", line: true },
  { key: "h3", before: "### ", after: "", line: true },
  { key: "code", before: "`", after: "`" },
  { key: "link", before: "[", after: "](https://)" },
  { key: "image", before: "![", after: "](https://)" },
  { key: "list", before: "- ", after: "", line: true },
] as const;

/**
 * "Muharrir" (AdminContent.dc.html): title, Markdown toolbar, text, and the two submit
 * buttons. The forms post to no-op actions until articles have an API.
 */
export function ArticleEditor({
  saveDraft,
  publish,
}: {
  saveDraft: () => Promise<void>;
  publish: () => Promise<void>;
}) {
  const t = useTranslations("content.editor");
  const text = useRef<HTMLTextAreaElement>(null);

  const apply = (tool: (typeof tools)[number]) => {
    const el = text.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    if ("line" in tool) {
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      el.setRangeText(tool.before, lineStart, lineStart, "end");
    } else {
      el.setRangeText(`${tool.before}${value.slice(start, end)}${tool.after}`, start, end, "end");
    }
    el.focus();
  };

  return (
    <form action={saveDraft} className="flex flex-col gap-3.5">
      <Field label={t("title")}>
        <Input
          size="md"
          name="title"
          placeholder={t("titlePlaceholder")}
          className="placeholder:text-body-alt"
        />
      </Field>
      <div
        role="toolbar"
        aria-label={t("toolbar")}
        aria-controls="article-text"
        className="rounded-input border-line-strong bg-base flex flex-wrap gap-1.5 border p-2"
      >
        {tools.map((tool) => (
          <button
            key={tool.key}
            type="button"
            onClick={() => apply(tool)}
            aria-label={t.has(`toolLabels.${tool.key}`) ? t(`toolLabels.${tool.key}`) : undefined}
            className="touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px]"
          >
            {t(`tools.${tool.key}`)}
          </button>
        ))}
      </div>
      <Field label={t("text")}>
        <Textarea
          ref={text}
          id="article-text"
          name="text"
          rows={4}
          placeholder={t("textPlaceholder")}
          className="placeholder:text-body-alt"
        />
      </Field>
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" {...outlineButton}>
          {t("saveDraft")}
        </Button>
        <Button type="submit" formAction={publish}>
          {t("publish")}
        </Button>
      </div>
    </form>
  );
}

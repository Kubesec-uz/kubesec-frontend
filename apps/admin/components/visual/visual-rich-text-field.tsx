"use client";

import type { Schemas } from "@kubesec/api-client";
import type { RichNode } from "@kubesec/visual-lesson/document";
import { useState } from "react";
import { RichTextField } from "@/components/content/pages/rich-text-field";
import { richTextToSource, sourceToRichText } from "@/lib/page-blocks";

type PageNode = Schemas["PageNode"];

/**
 * The text of a step: paragraphs and lists with bold, italic, code and links.
 *
 * This is the ONE place where the visual-lesson editor edits rich text (step 21, D-19.77). It
 * takes and gives the document's own nodes, so another editor (packages/content-editor) can
 * replace what is inside without a change anywhere else. For now it is the plain-text field of
 * the page editor: a textarea with a toolbar, whose signs lib/page-blocks.ts reads.
 */
export function VisualRichTextField({
  value,
  onChange,
  lang,
  error,
}: {
  value: RichNode[];
  onChange: (value: RichNode[]) => void;
  lang: string;
  error?: string;
}) {
  // The text as typed is kept beside the nodes it stands for: "**bold" is not yet a node, and
  // must not be rewritten under the cursor. Other nodes (undo, another language) reset it.
  const [held, setHeld] = useState(() => ({ nodes: value, source: toSource(value) }));
  if (held.nodes !== value) setHeld({ nodes: value, source: toSource(value) });
  return (
    <RichTextField
      lang={lang}
      error={error}
      value={held.source}
      onChange={(source) => {
        const nodes = sourceToRichText(source) as RichNode[];
        setHeld({ nodes, source });
        onChange(nodes);
      }}
    />
  );
}

// The nodes of a visual lesson and of a page are the same format (backend D-250).
const toSource = (nodes: RichNode[]) => richTextToSource(nodes as PageNode[]);

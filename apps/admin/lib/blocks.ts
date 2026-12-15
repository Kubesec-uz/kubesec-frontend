import type { Schemas } from "@kubesec/api-client";

/**
 * Texts are stored as blocks and written as plain text with a little Markdown:
 *
 *   ## Heading        a heading (lessons: `## Heading {#id}` when its anchor is not the default)
 *   ```               code, until the next line with ```
 *   > note            a callout (lessons)
 *   `code`, [text](href)   inside paragraphs and callouts (lessons)
 *
 * Everything else is a paragraph; an empty line ends it. The API has no other blocks, so bold
 * text, lists or images are not offered.
 */

type Piece = { kind: "h2" | "p" | "code" | "callout"; text: string };

function split(source: string): Piece[] {
  const pieces: Piece[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length === 0) return;
    const quoted = paragraph.every((line) => line.startsWith(">"));
    const lines = quoted ? paragraph.map((line) => line.replace(/^>\s?/, "")) : paragraph;
    pieces.push({ kind: quoted ? "callout" : "p", text: lines.join("\n").trim() });
    paragraph = [];
  };
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.startsWith("```")) {
      flush();
      const code: string[] = [];
      while (++i < lines.length && !lines[i]?.startsWith("```")) code.push(lines[i] ?? "");
      pieces.push({ kind: "code", text: code.join("\n") });
    } else if (line.startsWith("## ")) {
      flush();
      pieces.push({ kind: "h2", text: line.slice(3).trim() });
    } else if (line.trim() === "") {
      flush();
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return pieces.filter((piece) => piece.text.trim() !== "");
}

const join = (pieces: string[]) => pieces.join("\n\n");
const fence = (code: string) => `\`\`\`\n${code}\n\`\`\``;

export function articleToText(blocks: Schemas["ArticleBlock"][]): string {
  return join(
    blocks.map(({ type, text }) =>
      type === "h2" ? `## ${text}` : type === "code" ? fence(text) : text,
    ),
  );
}

export function textToArticle(source: string): Schemas["ArticleBlock"][] {
  // Articles have no callouts: a quoted paragraph stays as it was written.
  return split(source).map(({ kind, text }) =>
    kind === "callout" ? { type: "p", text: text.replace(/^/gm, "> ") } : { type: kind, text },
  );
}

/** The anchor of a heading, like the API's slugs: Latin letters and digits joined by hyphens. */
export function anchor(title: string): string {
  return title
    .toLowerCase()
    .replace(/[ʻʼ‘’'`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const INLINE = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

function toInline(text: string): Schemas["Inline"][] {
  const parts: Schemas["Inline"][] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > end) parts.push(text.slice(end, match.index));
    const [whole, code, label, href] = match;
    parts.push(code !== undefined ? { code } : { text: label ?? "", href: href ?? "" });
    end = match.index + whole.length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

const fromInline = (content: Schemas["Inline"][]) =>
  content
    .map((part) =>
      typeof part === "string"
        ? part
        : "code" in part
          ? `\`${part.code}\``
          : `[${part.text}](${part.href})`,
    )
    .join("");

export function docToText(blocks: Schemas["DocBlock"][]): string {
  return join(
    blocks.map((block) => {
      switch (block.type) {
        case "h2":
          return block.id === anchor(block.text)
            ? `## ${block.text}`
            : `## ${block.text} {#${block.id}}`;
        case "code":
          return fence(block.text);
        case "callout":
          return fromInline(block.content).replace(/^/gm, "> ");
        case "p":
          return fromInline(block.content);
      }
    }),
  );
}

export function textToDoc(source: string): Schemas["DocBlock"][] {
  const used = new Set<string>();
  /** Two headings must not share an anchor. */
  const free = (wanted: string) => {
    let id = wanted || "bolim";
    for (let n = 2; used.has(id); n++) id = `${wanted || "bolim"}-${n}`;
    used.add(id);
    return id;
  };
  return split(source).map(({ kind, text }) => {
    if (kind === "code") return { type: "code", text };
    if (kind !== "h2") return { type: kind, content: toInline(text) };
    const named = /^(.*?)\s*\{#([a-z0-9-]+)\}$/.exec(text);
    const title = named?.[1] ?? text;
    return { type: "h2", id: free(named?.[2] ?? anchor(title)), text: title };
  });
}

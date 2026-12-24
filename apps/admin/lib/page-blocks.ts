import type { Schemas } from "@kubesec/api-client";
import {
  isSafeHref,
  PAGE_BLOCK_TYPES,
  type EditablePageBlockType as PageBlockType,
} from "@kubesec/ui/page-blocks";

/**
 * The About page's blocks (the step 20 set). The API's `PageBlock` also has the reading set of
 * lessons and docs (step 21), which this editor does not hold.
 */
type PageBlock = Extract<Schemas["PageBlock"], { type: PageBlockType }>;
const EDITABLE: ReadonlySet<string> = new Set(PAGE_BLOCK_TYPES);
const isEditable = (block: Schemas["PageBlock"]): block is PageBlock => EDITABLE.has(block.type);
type PageInline = Schemas["PageInline"];
type PageLink = Schemas["PageLink"];
type PageRichTextNode = Schemas["PageNode"];

/**
 * The editor of an editable page (step 20 contract, 2.3). The API stores a list of typed blocks
 * and no HTML. The form keeps every optional text as a string (empty = absent) and a rich text
 * as plain text with a little Markdown, like lib/blocks.ts does for articles:
 *
 *   **bold**   _italic_   `code`   [text](href)
 *   - item     a bulleted list (one item per line)
 *   1. item    a numbered list
 *
 * Everything else is a paragraph; an empty line ends it. A backslash before one of these signs
 * writes the sign itself (`\_`). An underscore inside a word is a letter of the word
 * (`kube_system`): italic text starts after, and ends before, something that is not a letter or
 * a digit.
 */

/** The limits of contract 2.3, checked before saving so the form can name the field. */
export const LIMITS = {
  blocks: 200,
  pageTitle: 200,
  pageDescription: 300,
  eyebrow: 80,
  title: 200,
  lead: 600,
  headingText: 200,
  nodes: 100,
  /** Items of one list. */
  listItems: 100,
  /** Pieces of differently formatted text in one paragraph or list item. */
  inlines: 200,
  inlineText: 2000,
  alt: 300,
  caption: 300,
  name: 120,
  role: 160,
  bio: 1000,
  links: 5,
  linkLabel: 60,
  href: 2000,
  cards: 12,
  cardTitle: 120,
  cardText: 600,
  stats: 6,
  statValue: 20,
  statLabel: 80,
  ctaText: 600,
  buttonLabel: 60,
} as const;

/** Images the API takes (backend D-228): PNG, JPEG or WebP of at most 2 MiB. */
export const IMAGE_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export type CardItem = { title: string; text: string };
export type StatItem = { value: string; label: string };

type Fields =
  | { type: "hero"; eyebrow: string; title: string; lead: string }
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "richText"; source: string }
  | { type: "image"; mediaId: string; alt: string; caption: string }
  | {
      type: "teamMember";
      name: string;
      role: string;
      bio: string;
      photoMediaId: string;
      photoAlt: string;
      links: PageLink[];
    }
  | { type: "cards"; title: string; items: CardItem[] }
  | { type: "stats"; items: StatItem[] }
  | { type: "cta"; title: string; text: string; buttonLabel: string; href: string };

/** A block as the form holds it. `key` names it while it is moved around (never sent). */
export type EditorBlock = { key: string } & Fields;
export type EditorBlockOf<T extends PageBlockType> = Extract<EditorBlock, { type: T }>;

export const emptyCard: CardItem = { title: "", text: "" };
export const emptyStat: StatItem = { value: "", label: "" };
export const emptyLink: PageLink = { label: "", href: "" };

export function emptyBlock(type: PageBlockType, key: string): EditorBlock {
  switch (type) {
    case "hero":
      return { key, type, eyebrow: "", title: "", lead: "" };
    case "heading":
      return { key, type, level: 2, text: "" };
    case "richText":
      return { key, type, source: "" };
    case "image":
      return { key, type, mediaId: "", alt: "", caption: "" };
    case "teamMember":
      return { key, type, name: "", role: "", bio: "", photoMediaId: "", photoAlt: "", links: [] };
    case "cards":
      return { key, type, title: "", items: [{ ...emptyCard }] };
    case "stats":
      return { key, type, items: [{ ...emptyStat }] };
    case "cta":
      return { key, type, title: "", text: "", buttonLabel: "", href: "" };
  }
}

/** Whether nothing was written into a block yet: such a block is removed without asking. */
export function isBlank(block: EditorBlock): boolean {
  const blank = emptyBlock(block.type, block.key);
  return JSON.stringify(block) === JSON.stringify(blank);
}

// ---------------------------------------------------------------------------------------------
// Rich text ↔ plain text

type Marks = { bold?: true; italic?: true; code?: true; href?: string };
type Span = Marks & { text: string };

/** A letter or a digit: an underscore between two of them is part of the word. */
const WORD = /[\p{L}\p{N}]/u;
const isWord = (char: string | undefined) => char !== undefined && WORD.test(char);
/** The signs a backslash goes before in plain text; an underscore only outside a word. */
const SIGNS = /[\\`*[\]]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu;
/** ASCII punctuation: a backslash before one of these writes the sign itself. */
const PUNCTUATION = /[!-/:-@[-`{-~]/;

function closing(text: string, marker: string, from: number): number {
  for (let i = from; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text.startsWith(marker, i) && !(marker === "_" && isWord(text[i + 1]))) return i;
    else if (text[i] === "`" && marker !== "`") {
      const end = closing(text, "`", i + 1);
      if (end !== -1) i = end;
    } else if (text[i] === "[" && marker !== "`" && marker !== "]") {
      // A marker inside a link's address is part of the address.
      const link = linkAt(text, i);
      if (link) i = link.end;
    }
  }
  return -1;
}

/** `[label](href)` at `at`: the places of `]` and `)`, or null when it is not a link. */
function linkAt(text: string, at: number): { label: number; end: number } | null {
  const label = closing(text, "]", at + 1);
  if (label === -1 || text[label + 1] !== "(") return null;
  const end = text.indexOf(")", label + 2);
  if (end === -1) return null;
  const href = text.slice(label + 2, end);
  return href === "" || /\s/.test(href) ? null : { label, end };
}

function spans(text: string, marks: Marks): Span[] {
  const out: Span[] = [];
  let plain = "";
  const flush = () => {
    if (plain !== "") out.push({ ...marks, text: plain });
    plain = "";
  };
  /** A marked piece from `open` to its `marker`; false when the marker never closes. */
  const marked = (at: number, marker: string, inner: (text: string) => Span[]): number | false => {
    const end = closing(text, marker, at + marker.length);
    if (end === -1 || end === at + marker.length) return false;
    flush();
    out.push(...inner(text.slice(at + marker.length, end)));
    return end + marker.length;
  };
  let i = 0;
  while (i < text.length) {
    const char = text[i] ?? "";
    const next = text[i + 1];
    let after: number | false = false;
    if (char === "\\" && next !== undefined && PUNCTUATION.test(next)) {
      plain += next;
      after = i + 2;
    } else if (char === "`") {
      after = marked(i, "`", (code) => [
        { ...marks, code: true, text: code.replace(/\\([\\`])/g, "$1") },
      ]);
    } else if (char === "*" && next === "*" && !marks.bold) {
      after = marked(i, "**", (inner) => spans(inner, { ...marks, bold: true }));
    } else if (char === "_" && !marks.italic && !isWord(text[i - 1])) {
      after = marked(i, "_", (inner) => spans(inner, { ...marks, italic: true }));
    } else if (char === "[" && marks.href === undefined) {
      const link = linkAt(text, i);
      if (link) {
        flush();
        const href = text.slice(link.label + 2, link.end);
        out.push(...spans(text.slice(i + 1, link.label), { ...marks, href }));
        after = link.end + 1;
      }
    }
    if (after === false) {
      plain += char;
      i++;
    } else {
      i = after;
    }
  }
  flush();
  return out;
}

const sameMarks = (a: Span, b: Span) =>
  a.bold === b.bold && a.italic === b.italic && a.code === b.code && a.href === b.href;

function toInline(text: string): PageInline[] {
  const merged: Span[] = [];
  for (const span of spans(text, {})) {
    const last = merged.at(-1);
    if (last && sameMarks(last, span)) last.text += span.text;
    else merged.push({ ...span });
  }
  return merged.map((span) =>
    span.bold || span.italic || span.code || span.href !== undefined ? span : span.text,
  );
}

const percent = (char: string) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`;

const textOf = (part: PageInline | undefined) => (typeof part === "string" ? part : part?.text);

function fromInline(content: PageInline[]): string {
  return content
    .map((part, i) => {
      if (typeof part === "string") return part.replace(SIGNS, "\\$&");
      let text = part.code
        ? `\`${part.text.replace(/[\\`]/g, "\\$&")}\``
        : part.text.replace(SIGNS, "\\$&");
      // Italic text that touches a letter outside it (half a word in italics) cannot be written
      // with underscores: the text stays, the italics do not. This editor never produces it.
      const insideWord =
        isWord(textOf(content[i - 1])?.at(-1)) || isWord(textOf(content[i + 1])?.[0]);
      if (part.italic && !insideWord) text = `_${text}_`;
      if (part.bold) text = `**${text}**`;
      // A space or a bracket would end the address early.
      if (part.href) text = `[${text}](${part.href.replace(/[\s()]/g, percent)})`;
      return text;
    })
    .join("")
    .replace(/\s*\n\s*/g, " ");
}

const BULLET = /^\s*-\s+(.*)$/;
const NUMBER = /^\s*\d+\.\s+(.*)$/;
/** A paragraph that starts like a list item gets a backslash, so it stays a paragraph. */
const asParagraph = (line: string) =>
  line.trim().replace(/^(-(?=\s)|\d+(?=\.\s))/, (start) => (start === "-" ? "\\-" : `${start}\\`));

export function richTextToSource(nodes: PageRichTextNode[]): string {
  return nodes
    .map((node) => {
      if (node.kind === "p") return asParagraph(fromInline(node.content));
      return node.items
        .map((item, i) => `${node.kind === "ol" ? `${i + 1}.` : "-"} ${fromInline(item)}`)
        .join("\n");
    })
    .join("\n\n");
}

export function sourceToRichText(source: string): PageRichTextNode[] {
  const nodes: PageRichTextNode[] = [];
  let paragraph: string[] = [];
  let list: { kind: "ul" | "ol"; items: PageInline[][] } | null = null;
  const flush = () => {
    const content = toInline(paragraph.join(" "));
    if (content.length > 0) nodes.push({ kind: "p", content });
    if (list && list.items.length > 0) nodes.push(list);
    paragraph = [];
    list = null;
  };
  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBER.exec(line);
    const kind = bullet ? "ul" : numbered ? "ol" : null;
    if (line === "") {
      flush();
    } else if (kind) {
      if (paragraph.length > 0 || (list && list.kind !== kind)) flush();
      list ??= { kind, items: [] };
      const item = toInline((bullet ?? numbered)?.[1] ?? "");
      if (item.length > 0) list.items.push(item);
    } else {
      if (list) flush();
      paragraph.push(line);
    }
  }
  flush();
  return nodes;
}

/** The buttons over a rich text: what each writes around the selection or before its lines. */
export const RICH_TEXT_TOOLS = ["bold", "italic", "code", "link", "ul", "ol"] as const;
export type RichTextTool = (typeof RICH_TEXT_TOOLS)[number];

const WRAP = {
  bold: ["**", "**"],
  italic: ["_", "_"],
  code: ["`", "`"],
  link: ["[", "](https://)"],
} as const;

export type Edit = { value: string; start: number; end: number };

/**
 * Presses a toolbar button: the new text and the new selection. Bold, italic, code and link wrap
 * the selection (which stays selected, ready to be typed over); the list buttons mark every
 * selected line, and take the other list's mark away.
 */
export function applyTool(tool: RichTextTool, { value, start, end }: Edit): Edit {
  if (tool !== "ul" && tool !== "ol") {
    const [before, after] = WRAP[tool];
    return {
      value: value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end),
      start: start + before.length,
      end: end + before.length,
    };
  }
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const next = value.indexOf("\n", Math.max(end - 1, start));
  const to = next === -1 ? value.length : next;
  let n = 0;
  const lines = value
    .slice(from, to)
    .split("\n")
    .map((line) => {
      const text = (BULLET.exec(line) ?? NUMBER.exec(line))?.[1] ?? line.trim();
      return `${tool === "ol" ? `${++n}.` : "-"} ${text}`;
    })
    .join("\n");
  return {
    value: value.slice(0, from) + lines + value.slice(to),
    start: from,
    end: from + lines.length,
  };
}

// ---------------------------------------------------------------------------------------------
// Form ↔ API

const maybe = <K extends string>(name: K, value: string): { [key in K]?: string } => {
  const trimmed = value.trim();
  return trimmed === "" ? {} : ({ [name]: trimmed } as { [key in K]: string });
};

/** The blocks as the API takes them: texts trimmed, empty optional fields left out. */
export function fromEditor(blocks: readonly EditorBlock[]): PageBlock[] {
  return blocks.map((block): PageBlock => {
    switch (block.type) {
      case "hero":
        return {
          type: "hero",
          ...maybe("eyebrow", block.eyebrow),
          title: block.title.trim(),
          ...maybe("lead", block.lead),
        };
      case "heading":
        return { type: "heading", level: block.level, text: block.text.trim() };
      case "richText":
        return { type: "richText", nodes: sourceToRichText(block.source) };
      case "image":
        return {
          type: "image",
          mediaId: block.mediaId,
          alt: block.alt.trim(),
          ...maybe("caption", block.caption),
        };
      case "teamMember": {
        const links = block.links.map((link) => ({
          label: link.label.trim(),
          href: link.href.trim(),
        }));
        return {
          type: "teamMember",
          name: block.name.trim(),
          role: block.role.trim(),
          ...maybe("bio", block.bio),
          // The alt text belongs to the photo: without one it is not sent.
          ...(block.photoMediaId
            ? { photoMediaId: block.photoMediaId, photoAlt: block.photoAlt.trim() }
            : {}),
          ...(links.length > 0 ? { links } : {}),
        };
      }
      case "cards":
        return {
          type: "cards",
          ...maybe("title", block.title),
          items: block.items.map((item) => ({ title: item.title.trim(), text: item.text.trim() })),
        };
      case "stats":
        return {
          type: "stats",
          items: block.items.map((item) => ({
            value: item.value.trim(),
            label: item.label.trim(),
          })),
        };
      case "cta":
        return {
          type: "cta",
          title: block.title.trim(),
          ...maybe("text", block.text),
          buttonLabel: block.buttonLabel.trim(),
          href: block.href.trim(),
        };
    }
  });
}

/** The API's blocks as the form holds them; `key` gives each block its name. */
export function toEditor(
  blocks: readonly Schemas["PageBlock"][],
  key: (index: number) => string = (index) => `b${index}`,
): EditorBlock[] {
  return blocks.filter(isEditable).map((block, index): EditorBlock => {
    const k = key(index);
    switch (block.type) {
      case "hero":
        return {
          key: k,
          type: "hero",
          eyebrow: block.eyebrow ?? "",
          title: block.title,
          lead: block.lead ?? "",
        };
      case "heading":
        return { key: k, type: "heading", level: block.level === 3 ? 3 : 2, text: block.text };
      case "richText":
        return { key: k, type: "richText", source: richTextToSource(block.nodes) };
      case "image":
        return {
          key: k,
          type: "image",
          mediaId: block.mediaId,
          alt: block.alt,
          caption: block.caption ?? "",
        };
      case "teamMember":
        return {
          key: k,
          type: "teamMember",
          name: block.name,
          role: block.role,
          bio: block.bio ?? "",
          photoMediaId: block.photoMediaId ?? "",
          photoAlt: block.photoAlt ?? "",
          links: (block.links ?? []).map(({ label, href }) => ({ label, href })),
        };
      case "cards":
        return {
          key: k,
          type: "cards",
          title: block.title ?? "",
          items: block.items.map(({ title, text }) => ({ title, text })),
        };
      case "stats":
        return {
          key: k,
          type: "stats",
          items: block.items.map(({ value, label }) => ({ value, label })),
        };
      case "cta":
        return {
          key: k,
          type: "cta",
          title: block.title,
          text: block.text ?? "",
          buttonLabel: block.buttonLabel,
          href: block.href,
        };
    }
  });
}

// ---------------------------------------------------------------------------------------------
// The list

/** Moves a block one place up (-1) or down (1); the same list at either end. */
export function moveBlock<T>(blocks: T[], index: number, step: -1 | 1): T[] {
  const to = index + step;
  if (index < 0 || index >= blocks.length || to < 0 || to >= blocks.length) return blocks;
  const copy = [...blocks];
  [copy[index], copy[to]] = [copy[to] as T, copy[index] as T];
  return copy;
}

export const removeBlock = <T>(blocks: T[], index: number): T[] =>
  blocks.filter((_, i) => i !== index);

export const replaceBlock = <T>(blocks: T[], index: number, block: T): T[] =>
  blocks.map((old, i) => (i === index ? block : old));

/** A key no block of the list has. */
export function freeKey(blocks: readonly { key: string }[]): string {
  const used = new Set(blocks.map((block) => block.key));
  let n = blocks.length;
  while (used.has(`n${n}`)) n++;
  return `n${n}`;
}

// ---------------------------------------------------------------------------------------------
// Checks

export type Problem = "required" | "tooLong" | "unsafeHref" | "tooMany" | "none" | "invalid";
/**
 * What is wrong and where. `block` is the block's place (null: the page's own fields) and
 * `field` the path inside it, as the form names its fields (`alt`, `items.1.title`).
 */
export type Issue = { block: number | null; field: string; problem: Problem };

export type PageDraft = { title: string; description: string; blocks: readonly EditorBlock[] };

export function checkPage(page: PageDraft): Issue[] {
  const issues: Issue[] = [];
  let at: number | null = null;
  const add = (field: string, problem: Problem) => issues.push({ block: at, field, problem });
  const textField = (field: string, value: string, max: number, required = true) => {
    const length = [...value.trim()].length;
    if (required && length === 0) add(field, "required");
    else if (length > max) add(field, "tooLong");
  };
  const href = (field: string, value: string) => {
    const trimmed = value.trim();
    if (trimmed === "") add(field, "required");
    else if (trimmed.length > LIMITS.href) add(field, "tooLong");
    else if (!isSafeHref(trimmed)) add(field, "unsafeHref");
  };
  const count = (field: string, length: number, max: number, min = 1) => {
    if (length < min) add(field, "none");
    else if (length > max) add(field, "tooMany");
  };
  const inline = (content: PageInline[]) => {
    if (content.length > LIMITS.inlines) add("source", "tooLong");
    for (const part of content) {
      const partText = typeof part === "string" ? part : part.text;
      if ([...partText].length > LIMITS.inlineText) add("source", "tooLong");
      if (typeof part !== "string" && part.href && !isSafeHref(part.href)) {
        add("source", "unsafeHref");
      }
    }
  };

  textField("title", page.title, LIMITS.pageTitle);
  textField("description", page.description, LIMITS.pageDescription, false);
  count("blocks", page.blocks.length, LIMITS.blocks);

  page.blocks.forEach((block, index) => {
    at = index;
    switch (block.type) {
      case "hero":
        textField("eyebrow", block.eyebrow, LIMITS.eyebrow, false);
        textField("title", block.title, LIMITS.title);
        textField("lead", block.lead, LIMITS.lead, false);
        break;
      case "heading":
        textField("text", block.text, LIMITS.headingText);
        break;
      case "richText": {
        const nodes = sourceToRichText(block.source);
        count("source", nodes.length, LIMITS.nodes);
        for (const node of nodes) {
          if (node.kind === "p") inline(node.content);
          else {
            if (node.items.length > LIMITS.listItems) add("source", "tooMany");
            node.items.forEach(inline);
          }
        }
        break;
      }
      case "image":
        if (block.mediaId === "") add("mediaId", "required");
        textField("alt", block.alt, LIMITS.alt);
        textField("caption", block.caption, LIMITS.caption, false);
        break;
      case "teamMember":
        textField("name", block.name, LIMITS.name);
        textField("role", block.role, LIMITS.role);
        textField("bio", block.bio, LIMITS.bio, false);
        if (block.photoMediaId !== "") textField("photoAlt", block.photoAlt, LIMITS.alt);
        count("links", block.links.length, LIMITS.links, 0);
        block.links.forEach((link, i) => {
          textField(`links.${i}.label`, link.label, LIMITS.linkLabel);
          href(`links.${i}.href`, link.href);
        });
        break;
      case "cards":
        textField("title", block.title, LIMITS.title, false);
        count("items", block.items.length, LIMITS.cards);
        block.items.forEach((item, i) => {
          textField(`items.${i}.title`, item.title, LIMITS.cardTitle);
          textField(`items.${i}.text`, item.text, LIMITS.cardText);
        });
        break;
      case "stats":
        count("items", block.items.length, LIMITS.stats);
        block.items.forEach((item, i) => {
          textField(`items.${i}.value`, item.value, LIMITS.statValue);
          textField(`items.${i}.label`, item.label, LIMITS.statLabel);
        });
        break;
      case "cta":
        textField("title", block.title, LIMITS.title);
        textField("text", block.text, LIMITS.ctaText, false);
        textField("buttonLabel", block.buttonLabel, LIMITS.buttonLabel);
        href("href", block.href);
        break;
    }
  });
  // A field is named once, with its first problem.
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const id = `${issue.block}:${issue.field}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** The problem of one field of one block, for the field's own error text. */
export const problemOf = (
  issues: readonly Issue[],
  block: number | null,
  field: string,
): Problem | undefined =>
  issues.find((issue) => issue.block === block && issue.field === field)?.problem;

/**
 * What the API refused, as the form's own findings. The API names a value by its JSON pointer
 * (`/blocks/2/items/0/title`, `/title`); inside a rich text every pointer is the one text field.
 */
export function issuesFromPointers(pointers: readonly string[]): Issue[] {
  const issues: Issue[] = [];
  for (const pointer of pointers) {
    const [, first, index, ...rest] = pointer.split("/");
    const inBlock = first === "blocks" && index !== undefined && /^\d+$/.test(index);
    const issue: Issue = inBlock
      ? {
          block: Number(index),
          field: rest[0] === "nodes" ? "source" : rest.join(".") || "type",
          problem: "invalid",
        }
      : { block: null, field: first ?? "", problem: "invalid" };
    if (!issues.some((known) => known.block === issue.block && known.field === issue.field)) {
      issues.push(issue);
    }
  }
  return issues;
}

/** The places of the blocks that have a finding, for the summary above the buttons. */
export const blocksWithIssues = (issues: readonly Issue[]): number[] =>
  [...new Set(issues.flatMap((issue) => (issue.block === null ? [] : [issue.block])))].sort(
    (a, b) => a - b,
  );

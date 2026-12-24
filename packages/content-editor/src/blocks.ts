import type { Schemas } from "@kubesec/api-client";
import { isSafeHref, PAGE_BLOCK_TYPES } from "@kubesec/ui/page-blocks";

type PageBlock = Schemas["PageBlock"];
/** Every block type the API knows: the page set (step 20) and the reading set (step 21). */
export type BlockType = PageBlock["type"];
type PageInline = Schemas["PageInline"];
type PageLink = Schemas["PageLink"];
type PageRichTextNode = Schemas["PageNode"];

/**
 * The data side of the block editor, without React: the admin app and the web app's teacher area
 * share it (step 21). It began as the editor of an editable page (step 20 contract, 2.3) and
 * now also knows the blocks of lessons and docs pages (step 21 contract, 1). The API stores a
 * list of typed blocks and no HTML. The form keeps every optional text as a string (empty = absent) and a rich text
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

/**
 * The limits of the contracts (step 20: 2.3, step 21: 1), checked before saving so the form can
 * name the field.
 */
export const LIMITS = {
  /** Blocks of an editable page. */
  blocks: 200,
  /** Blocks of a lesson or docs page. */
  contentBlocks: 300,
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
  anchor: 80,
  codeText: 20000,
  filename: 120,
  terminalLines: 200,
  terminalText: 2000,
  prompt: 20,
  calloutTitle: 120,
  columns: 12,
  rows: 200,
  tabs: 8,
  minTabs: 2,
  tabLabel: 60,
  labLabel: 120,
} as const;

/** The types an editable page takes (step 20), in the order of the "add" list. */
export const PAGE_TYPES: readonly BlockType[] = PAGE_BLOCK_TYPES;

/** The types a lesson or docs page takes (step 21 contract, 1), in the order of the "add" list. */
export const READING_TYPES = [
  "heading",
  "richText",
  "code",
  "terminal",
  "callout",
  "image",
  "table",
  "tabs",
  "quiz",
  "labLink",
  "visual",
  "video",
] as const satisfies readonly BlockType[];

/** The languages of a code block: the API's fixed list (backend D-241). */
export const CODE_LANGUAGES = [
  "bash",
  "sh",
  "yaml",
  "json",
  "hcl",
  "dockerfile",
  "go",
  "python",
  "rust",
  "sql",
  "ini",
  "toml",
  "diff",
  "text",
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export const CALLOUT_VARIANTS = ["note", "warning", "security"] as const;
export type CalloutVariant = (typeof CALLOUT_VARIANTS)[number];

/** A heading's anchor as the API takes it. */
export const ANCHOR = /^[a-z0-9][a-z0-9-]{0,79}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

/** Images the API takes (backend D-228): PNG, JPEG or WebP of at most 2 MiB. */
export const IMAGE_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export type CardItem = { title: string; text: string };
export type StatItem = { value: string; label: string };
export type TerminalLine = Schemas["TerminalLine"];
/** A tab in the form: its own list of blocks (any reading block except tabs). */
export type EditorTab = { key: string; label: string; blocks: EditorBlock[] };

type Fields =
  | { type: "hero"; eyebrow: string; title: string; lead: string }
  /** `id` is the anchor: empty until the API makes one from the text, then kept. */
  | { type: "heading"; level: 2 | 3; text: string; id: string }
  | { type: "code"; language: CodeLanguage; text: string; filename: string }
  | { type: "terminal"; prompt: string; lines: TerminalLine[] }
  | { type: "callout"; variant: CalloutVariant; title: string; source: string }
  /** Every cell is a line of text with the inline signs of a rich text. */
  | { type: "table"; caption: string; header: string[]; rows: string[][] }
  | { type: "tabs"; tabs: EditorTab[] }
  | { type: "quiz"; lessonId: string }
  | { type: "labLink"; templateId: string; label: string }
  | { type: "visual"; visualId: string }
  /** One of the two is sent: the recording of a live lesson, or an https address. */
  | { type: "video"; source: "lecture" | "url"; lectureId: string; url: string }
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
export type EditorBlockOf<T extends BlockType> = Extract<EditorBlock, { type: T }>;

export const emptyCard: CardItem = { title: "", text: "" };
export const emptyStat: StatItem = { value: "", label: "" };
export const emptyLink: PageLink = { label: "", href: "" };

export const emptyLine: TerminalLine = { kind: "command", text: "" };
const emptyTab = (key: string): EditorTab => ({ key, label: "", blocks: [] });

export function emptyBlock(type: BlockType, key: string): EditorBlock {
  switch (type) {
    case "hero":
      return { key, type, eyebrow: "", title: "", lead: "" };
    case "heading":
      return { key, type, level: 2, text: "", id: "" };
    case "code":
      return { key, type, language: "bash", text: "", filename: "" };
    case "terminal":
      return { key, type, prompt: "", lines: [{ ...emptyLine }] };
    case "callout":
      return { key, type, variant: "note", title: "", source: "" };
    case "table":
      return { key, type, caption: "", header: ["", ""], rows: [["", ""]] };
    case "tabs":
      return { key, type, tabs: [emptyTab(`${key}t0`), emptyTab(`${key}t1`)] };
    case "quiz":
      return { key, type, lessonId: "" };
    case "labLink":
      return { key, type, templateId: "", label: "" };
    case "visual":
      return { key, type, visualId: "" };
    case "video":
      return { key, type, source: "lecture", lectureId: "", url: "" };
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

/** One line of text with the inline signs, as the API's pieces. */
export function toInline(text: string): PageInline[] {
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

/** The API's pieces of one line, as text with the inline signs. */
export function fromInline(content: PageInline[]): string {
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

const newlines = (text: string) => text.replace(/\r\n?/g, "\n");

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
        return {
          type: "heading",
          level: block.level,
          text: block.text.trim(),
          ...maybe("id", block.id),
        };
      case "richText":
        return { type: "richText", nodes: sourceToRichText(block.source) };
      case "code":
        // Not trimmed: the indentation of the first line and the tabs are the author's.
        return {
          type: "code",
          language: block.language,
          text: newlines(block.text),
          ...maybe("filename", block.filename),
        };
      case "terminal":
        return {
          type: "terminal",
          lines: block.lines.map(({ kind, text }) => ({ kind, text: text.replace(/[\r\n]/g, "") })),
          ...maybe("prompt", block.prompt),
        };
      case "callout":
        return {
          type: "callout",
          variant: block.variant,
          ...maybe("title", block.title),
          nodes: sourceToRichText(block.source),
        };
      case "table":
        return {
          type: "table",
          header: block.header.map(toInline),
          rows: block.rows.map((row) => row.map(toInline)),
          ...maybe("caption", block.caption),
        };
      case "tabs":
        return {
          type: "tabs",
          tabs: block.tabs.map((tab) => ({
            label: tab.label.trim(),
            blocks: fromEditor(tab.blocks),
          })),
        };
      case "quiz":
        return { type: "quiz", lessonId: block.lessonId };
      case "labLink":
        return { type: "labLink", templateId: block.templateId, ...maybe("label", block.label) };
      case "visual":
        return { type: "visual", visualId: block.visualId.trim() };
      case "video":
        return block.source === "lecture"
          ? { type: "video", lectureId: block.lectureId }
          : { type: "video", url: block.url.trim() };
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
  blocks: readonly PageBlock[],
  key: (index: number) => string = (index) => `b${index}`,
): EditorBlock[] {
  return blocks.map((block, index): EditorBlock => {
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
        return {
          key: k,
          type: "heading",
          level: block.level === 3 ? 3 : 2,
          text: block.text,
          id: block.id ?? "",
        };
      case "richText":
        return { key: k, type: "richText", source: richTextToSource(block.nodes) };
      case "code":
        return {
          key: k,
          type: "code",
          language: CODE_LANGUAGES.find((known) => known === block.language) ?? "text",
          text: block.text,
          filename: block.filename ?? "",
        };
      case "terminal":
        return {
          key: k,
          type: "terminal",
          prompt: block.prompt ?? "",
          lines: block.lines.map(({ kind, text }) => ({ kind, text })),
        };
      case "callout":
        return {
          key: k,
          type: "callout",
          variant: block.variant,
          title: block.title ?? "",
          source: richTextToSource(block.nodes),
        };
      case "table":
        return {
          key: k,
          type: "table",
          caption: block.caption ?? "",
          header: block.header.map(fromInline),
          rows: block.rows.map((row) => row.map(fromInline)),
        };
      case "tabs":
        return {
          key: k,
          type: "tabs",
          tabs: block.tabs.map((tab, t) => ({
            key: `${k}t${t}`,
            label: tab.label,
            blocks: toEditor(tab.blocks, (inner) => `${k}t${t}b${inner}`),
          })),
        };
      case "quiz":
        return { key: k, type: "quiz", lessonId: block.lessonId };
      case "labLink":
        return { key: k, type: "labLink", templateId: block.templateId, label: block.label ?? "" };
      case "visual":
        return { key: k, type: "visual", visualId: block.visualId };
      case "video":
        return {
          key: k,
          type: "video",
          source: block.lectureId || !block.url ? "lecture" : "url",
          lectureId: block.lectureId ?? "",
          url: block.url ?? "",
        };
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

/**
 * A key no block of the list has. A list inside a tab passes the tab's key as `prefix`, so its
 * keys differ from those of every other list on the page.
 */
export function freeKey(blocks: readonly { key: string }[], prefix = ""): string {
  const used = new Set(blocks.map((block) => block.key));
  let n = blocks.length;
  while (used.has(`${prefix}n${n}`)) n++;
  return `${prefix}n${n}`;
}

// ---------------------------------------------------------------------------------------------
// Terminal, table, anchors

/**
 * A pasted terminal session as lines: a line that starts with the prompt and a space (`$ ls`) is
 * a command, every other line is output. Empty lines at the end are dropped.
 */
export function transcriptToLines(text: string, prompt = "$"): TerminalLine[] {
  const sign = prompt.trim() || "$";
  const lines = newlines(text).replace(/\n+$/, "").split("\n");
  if (lines.length === 1 && lines[0] === "") return [];
  return lines.map((line) =>
    line === sign || line.startsWith(`${sign} `)
      ? { kind: "command", text: line.slice(sign.length + 1) }
      : { kind: "output", text: line },
  );
}

/** A table with one more column at the end, or without column `at`. */
export function withColumn<T extends { header: string[]; rows: string[][] }>(table: T): T {
  return {
    ...table,
    header: [...table.header, ""],
    rows: table.rows.map((row) => [...row, ""]),
  };
}
export function withoutColumn<T extends { header: string[]; rows: string[][] }>(
  table: T,
  at: number,
): T {
  const without = (cells: string[]) => cells.filter((_, i) => i !== at);
  return { ...table, header: without(table.header), rows: table.rows.map(without) };
}
export function withRow<T extends { header: string[]; rows: string[][] }>(table: T): T {
  return { ...table, rows: [...table.rows, table.header.map(() => "")] };
}
export function withoutRow<T extends { header: string[]; rows: string[][] }>(
  table: T,
  at: number,
): T {
  return { ...table, rows: table.rows.filter((_, i) => i !== at) };
}

/**
 * The anchors the API gave to headings that had none, put into the form's blocks (also inside
 * tabs). A block whose type or place changed since is left alone: the form is what the author
 * sees, the answer only fills what was empty.
 */
export function adoptAnchors(
  blocks: readonly EditorBlock[],
  saved: readonly PageBlock[],
): EditorBlock[] {
  return blocks.map((block, index) => {
    const answer = saved[index];
    if (block.type === "heading" && answer?.type === "heading" && block.id.trim() === "") {
      return { ...block, id: answer.id ?? "" };
    }
    if (block.type === "tabs" && answer?.type === "tabs") {
      return {
        ...block,
        tabs: block.tabs.map((tab, t) => ({
          ...tab,
          blocks: adoptAnchors(tab.blocks, answer.tabs[t]?.blocks ?? []),
        })),
      };
    }
    return block;
  });
}

// ---------------------------------------------------------------------------------------------
// Checks

export type Problem =
  | "required"
  | "tooLong"
  | "unsafeHref"
  | "tooMany"
  | "none"
  | "invalid"
  /** An anchor that is not lower-case letters, digits and "-". */
  | "anchor"
  /** An anchor another heading of the text already has. */
  | "duplicate"
  /** A video address that is not https. */
  | "https"
  /** An id that cannot be one. */
  | "uuid";
/**
 * What is wrong and where. `block` is the block's place (null: the page's own fields) and
 * `field` the path inside it, as the form names its fields (`alt`, `items.1.title`). A block
 * inside a tab is named from its tabs block: `tabs.1.blocks.0.text`.
 */
export type Issue = { block: number | null; field: string; problem: Problem };

export type PageDraft = { title: string; description: string; blocks: readonly EditorBlock[] };

type Add = (field: string, problem: Problem) => void;

const textField = (add: Add, field: string, value: string, max: number, required = true) => {
  const length = [...value.trim()].length;
  if (required && length === 0) add(field, "required");
  else if (length > max) add(field, "tooLong");
};
const count = (add: Add, field: string, length: number, max: number, min = 1) => {
  if (length < min) add(field, "none");
  else if (length > max) add(field, "tooMany");
};
const inline = (add: Add, field: string, content: PageInline[]) => {
  if (content.length > LIMITS.inlines) add(field, "tooLong");
  for (const part of content) {
    const partText = typeof part === "string" ? part : part.text;
    if ([...partText].length > LIMITS.inlineText) add(field, "tooLong");
    if (typeof part !== "string" && part.href && !isSafeHref(part.href)) add(field, "unsafeHref");
  }
};
const richText = (add: Add, source: string) => {
  const nodes = sourceToRichText(source);
  count(add, "source", nodes.length, LIMITS.nodes);
  for (const node of nodes) {
    if (node.kind === "p") inline(add, "source", node.content);
    else {
      if (node.items.length > LIMITS.listItems) add("source", "tooMany");
      node.items.forEach((item) => inline(add, "source", item));
    }
  }
};

/** The findings of one block, named by its own fields. `anchors` collects the anchors seen. */
function checkBlock(block: EditorBlock, add: Add, anchors: Set<string>) {
  const href = (field: string, value: string) => {
    const trimmed = value.trim();
    if (trimmed === "") add(field, "required");
    else if (trimmed.length > LIMITS.href) add(field, "tooLong");
    else if (!isSafeHref(trimmed)) add(field, "unsafeHref");
  };
  switch (block.type) {
    case "hero":
      textField(add, "eyebrow", block.eyebrow, LIMITS.eyebrow, false);
      textField(add, "title", block.title, LIMITS.title);
      textField(add, "lead", block.lead, LIMITS.lead, false);
      break;
    case "heading": {
      textField(add, "text", block.text, LIMITS.headingText);
      const anchor = block.id.trim();
      if (anchor === "") break;
      if (!ANCHOR.test(anchor)) add("id", "anchor");
      else if (anchors.has(anchor)) add("id", "duplicate");
      anchors.add(anchor);
      break;
    }
    case "richText":
      richText(add, block.source);
      break;
    case "code":
      // Spaces are text here: only a block without any character is empty.
      if (block.text === "") add("text", "required");
      else if ([...block.text].length > LIMITS.codeText) add("text", "tooLong");
      textField(add, "filename", block.filename, LIMITS.filename, false);
      break;
    case "terminal":
      textField(add, "prompt", block.prompt, LIMITS.prompt, false);
      count(add, "lines", block.lines.length, LIMITS.terminalLines);
      block.lines.forEach((line, i) => {
        if ([...line.text].length > LIMITS.terminalText) add(`lines.${i}.text`, "tooLong");
      });
      break;
    case "callout":
      textField(add, "title", block.title, LIMITS.calloutTitle, false);
      richText(add, block.source);
      break;
    case "image":
      if (block.mediaId === "") add("mediaId", "required");
      textField(add, "alt", block.alt, LIMITS.alt);
      textField(add, "caption", block.caption, LIMITS.caption, false);
      break;
    case "table":
      textField(add, "caption", block.caption, LIMITS.caption, false);
      count(add, "header", block.header.length, LIMITS.columns);
      count(add, "rows", block.rows.length, LIMITS.rows);
      block.header.forEach((cell, c) => {
        inline(add, `header.${c}`, toInline(cell));
      });
      block.rows.forEach((row, r) =>
        row.forEach((cell, c) => inline(add, `rows.${r}.${c}`, toInline(cell))),
      );
      break;
    case "tabs":
      if (block.tabs.length < LIMITS.minTabs) add("tabs", "none");
      else if (block.tabs.length > LIMITS.tabs) add("tabs", "tooMany");
      block.tabs.forEach((tab, t) => {
        textField(add, `tabs.${t}.label`, tab.label, LIMITS.tabLabel);
        tab.blocks.forEach((inner, i) => {
          // The API has no tabs inside tabs; the form never offers them.
          if (inner.type === "tabs") add(`tabs.${t}.blocks.${i}.type`, "invalid");
          else
            checkBlock(
              inner,
              (field, problem) => add(`tabs.${t}.blocks.${i}.${field}`, problem),
              anchors,
            );
        });
      });
      break;
    case "quiz":
      if (block.lessonId === "") add("lessonId", "required");
      break;
    case "labLink":
      if (block.templateId === "") add("templateId", "required");
      textField(add, "label", block.label, LIMITS.labLabel, false);
      break;
    case "visual":
      if (block.visualId.trim() === "") add("visualId", "required");
      else if (!isUuid(block.visualId.trim())) add("visualId", "uuid");
      break;
    case "video":
      if (block.source === "lecture") {
        if (block.lectureId === "") add("lectureId", "required");
      } else {
        const url = block.url.trim();
        if (url === "") add("url", "required");
        else if (url.length > LIMITS.href) add("url", "tooLong");
        else if (!/^https:\/\/[^\s/]+/i.test(url)) add("url", "https");
      }
      break;
    case "teamMember":
      textField(add, "name", block.name, LIMITS.name);
      textField(add, "role", block.role, LIMITS.role);
      textField(add, "bio", block.bio, LIMITS.bio, false);
      if (block.photoMediaId !== "") textField(add, "photoAlt", block.photoAlt, LIMITS.alt);
      count(add, "links", block.links.length, LIMITS.links, 0);
      block.links.forEach((link, i) => {
        textField(add, `links.${i}.label`, link.label, LIMITS.linkLabel);
        href(`links.${i}.href`, link.href);
      });
      break;
    case "cards":
      textField(add, "title", block.title, LIMITS.title, false);
      count(add, "items", block.items.length, LIMITS.cards);
      block.items.forEach((item, i) => {
        textField(add, `items.${i}.title`, item.title, LIMITS.cardTitle);
        textField(add, `items.${i}.text`, item.text, LIMITS.cardText);
      });
      break;
    case "stats":
      count(add, "items", block.items.length, LIMITS.stats);
      block.items.forEach((item, i) => {
        textField(add, `items.${i}.value`, item.value, LIMITS.statValue);
        textField(add, `items.${i}.label`, item.label, LIMITS.statLabel);
      });
      break;
    case "cta":
      textField(add, "title", block.title, LIMITS.title);
      textField(add, "text", block.text, LIMITS.ctaText, false);
      textField(add, "buttonLabel", block.buttonLabel, LIMITS.buttonLabel);
      href("href", block.href);
      break;
  }
}

/** A field is named once, with its first problem. */
function firstPerField(issues: Issue[]): Issue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const id = `${issue.block}:${issue.field}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/**
 * The findings of a list of blocks. `max` is the most blocks the text may have (a page 200, a
 * lesson or docs page 300); `min` is 0 where the blocks are optional (the text under a video).
 */
export function checkBlocks(
  blocks: readonly EditorBlock[],
  { max = LIMITS.blocks, min = 1 }: { max?: number; min?: number } = {},
): Issue[] {
  const issues: Issue[] = [];
  const anchors = new Set<string>();
  if (blocks.length < min) issues.push({ block: null, field: "blocks", problem: "none" });
  else if (blocks.length > max) issues.push({ block: null, field: "blocks", problem: "tooMany" });
  blocks.forEach((block, index) => {
    checkBlock(block, (field, problem) => issues.push({ block: index, field, problem }), anchors);
  });
  return firstPerField(issues);
}

export function checkPage(page: PageDraft): Issue[] {
  const issues: Issue[] = [];
  const add: Add = (field, problem) => issues.push({ block: null, field, problem });
  textField(add, "title", page.title, LIMITS.pageTitle);
  textField(add, "description", page.description, LIMITS.pageDescription, false);
  return firstPerField([...issues, ...checkBlocks(page.blocks)]);
}

/** The problem of one field of one block, for the field's own error text. */
export const problemOf = (
  issues: readonly Issue[],
  block: number | null,
  field: string,
): Problem | undefined =>
  issues.find((issue) => issue.block === block && issue.field === field)?.problem;

/**
 * A pointer inside a block, as the form names the field. Inside a rich text (and a callout's
 * text) every pointer is the one text field; a table cell is one field whatever piece of it was
 * refused; a block inside a tab keeps its place (`tabs.1.blocks.0.` and then its own field).
 */
function fieldOf(parts: readonly string[]): string {
  const [first, a, b, c, ...rest] = parts;
  if (first === undefined) return "type";
  if (first === "nodes") return "source";
  if (first === "header" && a !== undefined) return `header.${a}`;
  if (first === "rows" && a !== undefined && b !== undefined) return `rows.${a}.${b}`;
  if (first === "tabs" && a !== undefined && b === "blocks" && c !== undefined) {
    return `tabs.${a}.blocks.${c}.${fieldOf(rest)}`;
  }
  return parts.join(".");
}

/**
 * What the API refused, as the form's own findings. The API names a value by its JSON pointer
 * (`/blocks/2/items/0/title`, `/blocks/13/visualId`, `/blocks/4/tabs/1/blocks/0/text`, `/title`).
 */
export function issuesFromPointers(pointers: readonly string[]): Issue[] {
  const issues: Issue[] = [];
  for (const pointer of pointers) {
    const [, first, index, ...rest] = pointer.split("/");
    const inBlock = first === "blocks" && index !== undefined && /^\d+$/.test(index);
    const issue: Issue = inBlock
      ? { block: Number(index), field: fieldOf(rest), problem: "invalid" }
      : { block: null, field: first ?? "", problem: "invalid" };
    if (!issues.some((known) => known.block === issue.block && known.field === issue.field)) {
      issues.push(issue);
    }
  }
  return issues;
}

/** The findings of the blocks of one tab, named as that tab's own list names them. */
export function issuesInTab(issues: readonly Issue[], block: number, tab: number): Issue[] {
  const prefix = `tabs.${tab}.blocks.`;
  return issues.flatMap((issue): Issue[] => {
    if (issue.block !== block || !issue.field.startsWith(prefix)) return [];
    const [index, ...field] = issue.field.slice(prefix.length).split(".");
    return index !== undefined && /^\d+$/.test(index)
      ? [{ block: Number(index), field: field.join(".") || "type", problem: issue.problem }]
      : [];
  });
}

/** The places of the blocks that have a finding, for the summary above the buttons. */
export const blocksWithIssues = (issues: readonly Issue[]): number[] =>
  [...new Set(issues.flatMap((issue) => (issue.block === null ? [] : [issue.block])))].sort(
    (a, b) => a - b,
  );

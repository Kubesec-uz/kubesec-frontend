/**
 * The blocks of an editable page (step 20 contract, 2.3). No block holds HTML: every text is
 * rendered as text. Optional fields may be absent or `null`.
 */
export type PageInline =
  | string
  | {
      text: string;
      bold?: boolean | null;
      italic?: boolean | null;
      code?: boolean | null;
      href?: string | null;
    };

export type PageRichTextNode =
  { kind: "p"; content: PageInline[] } | { kind: "ul" | "ol"; items: PageInline[][] };

export type PageLink = { label: string; href: string };

export type PageHeroBlock = {
  type: "hero";
  eyebrow?: string | null;
  title: string;
  lead?: string | null;
};
/**
 * `level` is 2 or 3; any other number is drawn as 2. `id` is the anchor of a heading in a lesson
 * or a docs page (the API sets it); the About page's headings have none.
 */
export type PageHeadingBlock = { type: "heading"; level: number; text: string; id?: string | null };
export type PageRichTextBlock = { type: "richText"; nodes: PageRichTextNode[] };
export type PageImageBlock = {
  type: "image";
  mediaId: string;
  /** The address on the API's origin, which answers carry; the apps serve the image themselves. */
  mediaUrl?: string | null;
  alt: string;
  caption?: string | null;
};
export type PageTeamMemberBlock = {
  type: "teamMember";
  name: string;
  role: string;
  bio?: string | null;
  photoMediaId?: string | null;
  /** As `mediaUrl` of an image. */
  photoUrl?: string | null;
  photoAlt?: string | null;
  links?: PageLink[] | null;
};
export type PageCardsBlock = {
  type: "cards";
  title?: string | null;
  items: { title: string; text: string }[];
};
export type PageStatsBlock = { type: "stats"; items: { value: string; label: string }[] };
export type PageCtaBlock = {
  type: "cta";
  title: string;
  text?: string | null;
  buttonLabel: string;
  href: string;
};

/*
 * The reading set (step 21 contract, section 1): what a lesson and a docs page hold besides
 * headings, rich text and images. Answers to readers add `title`, `slug` and `embedUrl`.
 */
export type PageCodeBlock = {
  type: "code";
  /** One of the API's list (`bash`, `yaml`, …, `text`). */
  language: string;
  text: string;
  filename?: string | null;
};
export type PageTerminalLine = { kind: "command" | "output"; text: string };
export type PageTerminalBlock = {
  type: "terminal";
  lines: PageTerminalLine[];
  /** `$` when absent. */
  prompt?: string | null;
};
export type PageCalloutVariant = "note" | "warning" | "security";
export type PageCalloutBlock = {
  type: "callout";
  variant: PageCalloutVariant;
  title?: string | null;
  nodes: PageRichTextNode[];
};
export type PageTableBlock = {
  type: "table";
  header: PageInline[][];
  rows: PageInline[][][];
  caption?: string | null;
};
export type PageTab = { label: string; blocks: PageBlock[] };
export type PageTabsBlock = { type: "tabs"; tabs: PageTab[] };
export type PageQuizBlock = {
  type: "quiz";
  lessonId: string;
  slug?: string | null;
  title?: string | null;
};
export type PageLabLinkBlock = {
  type: "labLink";
  templateId: string;
  label?: string | null;
  title?: string | null;
};
export type PageVisualBlock = {
  type: "visual";
  visualId: string;
  slug?: string | null;
  title?: string | null;
};
export type PageVideoBlock = {
  type: "video";
  lectureId?: string | null;
  url?: string | null;
  embedUrl?: string | null;
};

export type PageBlock =
  | PageHeroBlock
  | PageHeadingBlock
  | PageRichTextBlock
  | PageImageBlock
  | PageTeamMemberBlock
  | PageCardsBlock
  | PageStatsBlock
  | PageCtaBlock
  | PageCodeBlock
  | PageTerminalBlock
  | PageCalloutBlock
  | PageTableBlock
  | PageTabsBlock
  | PageQuizBlock
  | PageLabLinkBlock
  | PageVisualBlock
  | PageVideoBlock;

export type PageBlockType = PageBlock["type"];

/** The types an editable page (About) takes: the step 20 set. */
export const PAGE_BLOCK_TYPES = [
  "hero",
  "heading",
  "richText",
  "image",
  "teamMember",
  "cards",
  "stats",
  "cta",
] as const satisfies readonly PageBlockType[];

/** A type of the step 20 set, and a block of it: what the About page and its editor hold. */
export type EditablePageBlockType = (typeof PAGE_BLOCK_TYPES)[number];
export type EditablePageBlock = Extract<PageBlock, { type: EditablePageBlockType }>;

/** The types a lesson and a docs page take (contract section 1). */
export const READING_BLOCK_TYPES = [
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
] as const satisfies readonly PageBlockType[];

export type ReadingBlockType = (typeof READING_BLOCK_TYPES)[number];
/** A block of the reading set. */
export type ReadingBlock = Extract<PageBlock, { type: ReadingBlockType }>;

const READING: ReadonlySet<string> = new Set(READING_BLOCK_TYPES);
export const isReadingBlock = (block: PageBlock): block is ReadingBlock => READING.has(block.type);

/** A heading of the "on this page" list. */
export type OutlineItem = { id: string; level: 2 | 3; text: string };

const ANCHOR = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * An anchor from a heading's text, for a heading that came without an `id` (a preview of a
 * draft): lower case, letters and digits, the rest a hyphen. Text without a Latin letter or a
 * digit gives `section`.
 */
export function headingAnchor(text: string): string {
  const slug = text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return slug || "section";
}

/**
 * The anchors of the headings in `blocks`, in order: the block's own `id` when it is a valid
 * one, else one made from its text; a second use of an anchor gets `-2`, `-3`. Headings inside
 * tabs are left out: a hidden tab cannot be scrolled to.
 */
export function headingIds(blocks: readonly PageBlock[]): Map<PageHeadingBlock, string> {
  const ids = new Map<PageHeadingBlock, string>();
  const used = new Set<string>();
  for (const block of blocks) {
    if (block.type !== "heading") continue;
    const base = block.id && ANCHOR.test(block.id) ? block.id : headingAnchor(block.text);
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    ids.set(block, id);
  }
  return ids;
}

/** The "on this page" list of a text: its h2 and h3 headings with their anchors. */
export function pageOutline(blocks: readonly PageBlock[]): OutlineItem[] {
  return [...headingIds(blocks)].map(([block, id]) => ({
    id,
    level: block.level === 3 ? 3 : 2,
    text: block.text,
  }));
}

/** What "copy" takes from a terminal block: its commands, one per line, without the output. */
export function terminalCommands(block: PageTerminalBlock): string {
  return block.lines
    .filter((line) => line.kind === "command")
    .map((line) => line.text)
    .join("\n");
}

/** What the page lays out as one piece; `index` is the place of its first block in the list. */
export type PageBlockGroup =
  | {
      kind: "single";
      index: number;
      block: PageHeroBlock | PageCardsBlock | PageStatsBlock | PageCtaBlock;
    }
  | { kind: "team"; index: number; heading?: PageHeadingBlock; members: PageTeamMemberBlock[] }
  | { kind: "prose"; index: number; blocks: ReadingBlock[] };

/**
 * Team members that follow each other form one grid, and a heading right before them is the
 * grid's title ("Jamoa"). Headings, texts, images and the other reading blocks that follow each other form one column
 * of text. Every other block stands alone.
 */
export function groupPageBlocks(blocks: readonly PageBlock[]): PageBlockGroup[] {
  const groups: PageBlockGroup[] = [];
  blocks.forEach((block, index) => {
    const last = groups.at(-1);
    switch (block.type) {
      case "teamMember": {
        if (last?.kind === "team") {
          last.members.push(block);
          return;
        }
        // A heading at the end of a text column moves over as the title of the team.
        const before = last?.kind === "prose" ? last.blocks.at(-1) : undefined;
        if (last?.kind === "prose" && before?.type === "heading") {
          last.blocks.pop();
          if (last.blocks.length === 0) groups.pop();
          groups.push({ kind: "team", index: index - 1, heading: before, members: [block] });
          return;
        }
        groups.push({ kind: "team", index, members: [block] });
        return;
      }
      case "hero":
      case "cards":
      case "stats":
      case "cta":
        groups.push({ kind: "single", index, block });
        return;
      default:
        // Headings, texts, images and the other reading blocks.
        if (last?.kind === "prose") last.blocks.push(block);
        else groups.push({ kind: "prose", index, blocks: [block] });
    }
  });
  return groups;
}

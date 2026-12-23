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
/** `level` is 2 or 3; any other number is drawn as 2. */
export type PageHeadingBlock = { type: "heading"; level: number; text: string };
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

export type PageBlock =
  | PageHeroBlock
  | PageHeadingBlock
  | PageRichTextBlock
  | PageImageBlock
  | PageTeamMemberBlock
  | PageCardsBlock
  | PageStatsBlock
  | PageCtaBlock;

export type PageBlockType = PageBlock["type"];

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

/** What the page lays out as one piece; `index` is the place of its first block in the list. */
export type PageBlockGroup =
  | {
      kind: "single";
      index: number;
      block: PageHeroBlock | PageCardsBlock | PageStatsBlock | PageCtaBlock;
    }
  | { kind: "team"; index: number; heading?: PageHeadingBlock; members: PageTeamMemberBlock[] }
  | {
      kind: "prose";
      index: number;
      blocks: (PageHeadingBlock | PageRichTextBlock | PageImageBlock)[];
    };

/**
 * Team members that follow each other form one grid, and a heading right before them is the
 * grid's title ("Jamoa"). Headings, texts and images that follow each other form one column of
 * text. Every other block stands alone.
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
      case "heading":
      case "richText":
      case "image":
        if (last?.kind === "prose") last.blocks.push(block);
        else groups.push({ kind: "prose", index, blocks: [block] });
        return;
      default:
        groups.push({ kind: "single", index, block });
    }
  });
  return groups;
}

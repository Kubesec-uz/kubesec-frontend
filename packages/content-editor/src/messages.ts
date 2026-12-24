import type { ReadingLabels } from "@kubesec/ui";
import type { BlockType, CalloutVariant, Problem, RichTextTool } from "./blocks";

/**
 * Every text the block editor shows. The package has no texts of its own: each app passes its
 * translations in this shape (the admin app: the `pages` part of its messages). `{name}` in a
 * text is filled in with `fill`.
 */
export type EditorMessages = {
  blocks: {
    title: string;
    empty: string;
    /** `{n}`, `{type}` */
    label: string;
    addType: string;
    add: string;
    /** `{name}` */
    moveUp: string;
    moveDown: string;
    remove: string;
    /** `{type}`, `{position}`, `{total}` */
    moved: string;
    /** `{name}` */
    added: string;
    removed: string;
    /** `{max}` */
    full: string;
    /** Above a block the server refused as a whole. */
    refused: string;
    removeConfirm: { title: string; /** `{name}` */ text: string; action: string; cancel: string };
  };
  types: Record<BlockType, string>;
  fields: {
    eyebrow: string;
    title: string;
    lead: string;
    level: string;
    level2: string;
    level3: string;
    headingText: string;
    anchor: string;
    anchorHint: string;
    text: string;
    image: string;
    alt: string;
    altHint: string;
    caption: string;
    name: string;
    role: string;
    bio: string;
    photo: string;
    photoAlt: string;
    links: string;
    /** `{n}` */
    linkN: string;
    addLink: string;
    linkLabel: string;
    href: string;
    hrefHint: string;
    cardsTitle: string;
    cards: string;
    cardN: string;
    addCard: string;
    stats: string;
    statN: string;
    addStat: string;
    statValue: string;
    statLabel: string;
    buttonLabel: string;
    language: string;
    filename: string;
    filenameHint: string;
    code: string;
    codeHint: string;
    prompt: string;
    promptHint: string;
    lines: string;
    /** `{n}` */
    lineN: string;
    lineKind: string;
    command: string;
    output: string;
    lineText: string;
    addLine: string;
    /** `{name}` */
    removeLine: string;
    transcript: string;
    transcriptHint: string;
    useTranscript: string;
    variant: string;
    variants: Record<CalloutVariant, string>;
    calloutTitle: string;
    tableCaption: string;
    table: string;
    tableHint: string;
    /** `{column}` */
    headerCell: string;
    /** `{row}`, `{column}` */
    cell: string;
    addRow: string;
    addColumn: string;
    /** `{n}` */
    removeRow: string;
    removeColumn: string;
    tabs: string;
    /** `{n}` */
    tabN: string;
    tabLabel: string;
    addTab: string;
    /** `{name}` */
    removeTab: string;
    /** `{name}` */
    tabBlocks: string;
    tabEmpty: string;
    quiz: string;
    lab: string;
    labLabel: string;
    labLabelHint: string;
    visual: string;
    visualHint: string;
    videoSource: string;
    videoLecture: string;
    videoUrl: string;
    lecture: string;
    url: string;
    urlHint: string;
  };
  picker: {
    search: string;
    choose: string;
    none: string;
    /** `{id}`: a chosen id that is not in the list. */
    unknown: string;
    /** `{shown}`, `{total}` */
    count: string;
  };
  rows: {
    none: string;
    /** `{name}` */
    actionsFor: string;
    moveUp: string;
    moveDown: string;
    delete: string;
  };
  problems: Record<Problem, string>;
  image: {
    choose: string;
    replace: string;
    remove: string;
    hint: string;
    uploading: string;
    wrongType: string;
    tooLarge: string;
  };
  richText: {
    toolbar: string;
    tools: Record<RichTextTool, string>;
    label: string;
    hint: string;
    placeholder: string;
  };
  preview: {
    title: string;
    empty: string;
    /** The word in the circle of a team member without a photo, per content language. */
    photo: Record<string, string>;
    /**
     * The reader's own words around a lesson's or docs page's blocks ("Copy", "Terminal", "Open
     * quiz"), per content language: the preview is drawn as the reader's page is.
     */
    reading: Record<string, ReadingLabels>;
  };
};

/** A text with its `{arguments}` filled in. */
export const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : whole,
  );

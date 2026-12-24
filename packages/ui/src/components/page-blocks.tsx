import { Fragment, type ReactNode } from "react";
import { cn } from "../lib/cn";
import {
  groupPageBlocks,
  headingIds,
  isReadingBlock,
  terminalCommands,
  type PageBlock,
  type PageCalloutBlock,
  type PageCalloutVariant,
  type PageCardsBlock,
  type PageCodeBlock,
  type PageCtaBlock,
  type PageHeadingBlock,
  type PageHeroBlock,
  type PageImageBlock,
  type PageInline,
  type PageLabLinkBlock,
  type PageQuizBlock,
  type PageRichTextNode,
  type PageStatsBlock,
  type PageTableBlock,
  type PageTabsBlock,
  type PageTeamMemberBlock,
  type PageTerminalBlock,
  type PageVideoBlock,
  type PageVisualBlock,
  type ReadingBlock,
} from "../lib/page-blocks";
import { isSafeHref, isSitePath } from "../lib/safe-href";
import { buttonVariants } from "./button";
import { AppLink } from "./navigation";
import { BlockTabs, CopyText } from "./page-blocks-client";

/** The renderer's own words in a lesson or a docs page, in the page's language. */
export type ReadingLabels = {
  /** On the copy button ("Nusxalash"), and what is announced after it ("Nusxalandi"). */
  copy: string;
  copied: string;
  /** The copy button's accessible name on a code block ("Kodni nusxalash"). */
  copyCode: string;
  /** The same on a terminal block: it takes the commands only ("Buyruqlarni nusxalash"). */
  copyCommands: string;
  /** The title bar of a terminal block ("Terminal"). */
  terminal: string;
  /** The name of a table without a caption ("Jadval"). */
  table: string;
  /** The link next to a heading ("Boʻlimga havola"); the heading's text is added. */
  headingLink: string;
  /** The kind of a callout, said in words: colour alone does not tell them apart. */
  callout: Record<PageCalloutVariant, string>;
  /** The kind line and the button of each card ("Test" / "Testni ochish"). */
  quiz: string;
  quizOpen: string;
  lab: string;
  labOpen: string;
  visual: string;
  visualOpen: string;
  video: string;
  videoOpen: string;
};

export type PageBlocksLabels = {
  /** In the circle of a team member without a photo ("Rasm"). */
  photo: string;
  /** Needed where the page may hold blocks of the reading set; without it they are left out. */
  reading?: ReadingLabels;
};

type MediaUrl = (mediaId: string) => string | undefined;

/** Where the cards of a text lead. A card without an address has no button. */
export type ReadingLinks = {
  quiz?: (block: PageQuizBlock) => string | undefined;
  lab?: (block: PageLabLinkBlock) => string | undefined;
  visual?: (block: PageVisualBlock) => string | undefined;
  video?: (block: PageVideoBlock) => string | undefined;
};

type Reading = {
  labels?: ReadingLabels;
  links?: ReadingLinks;
  mediaUrl?: MediaUrl;
  /** The player address of a video the page may frame (YouTube), or `null` for a link. */
  videoEmbed?: (url: string) => string | null;
  /** Draws a visual lesson in place; without it `VisualLessonSlot` shows a card with a link. */
  renderVisual?: (block: PageVisualBlock) => ReactNode;
  /** The headings' anchors (lessons and docs); the About page's headings have none. */
  ids?: Map<PageHeadingBlock, string>;
  /** `page`: the About page's sizes; `reading`: the Docs board's. */
  look: "page" | "reading";
};

const card = "rounded-card border border-line bg-card p-6";

/**
 * A link from user content. An address the API would refuse (`javascript:` and the like) is
 * never put into `href`: its text is shown without a link.
 */
function SafeLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (!isSafeHref(href)) return <span className={className}>{children}</span>;
  if (isSitePath(href)) {
    return (
      <AppLink href={href} className={className}>
        {children}
      </AppLink>
    );
  }
  const external = !href.startsWith("#") && !href.startsWith("mailto:");
  return (
    <a href={href} rel={external ? "noopener noreferrer" : undefined} className={className}>
      {children}
    </a>
  );
}

function Inline({ content }: { content: PageInline[] }) {
  return content.map((part, i) => {
    if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
    let node: ReactNode = part.text;
    if (part.code) node = <code className="text-accent-hover font-mono">{node}</code>;
    if (part.italic) node = <em>{node}</em>;
    if (part.bold) node = <strong className="text-fg font-semibold">{node}</strong>;
    if (part.href) {
      // Underlined: inside text the link colour alone is not distinguishable enough (WCAG 1.4.1).
      node = (
        <SafeLink href={part.href} className="underline underline-offset-2">
          {node}
        </SafeLink>
      );
    }
    return <Fragment key={i}>{node}</Fragment>;
  });
}

function Hero({ block, level }: { block: PageHeroBlock; level: 1 | 2 }) {
  const Title = level === 2 ? "h2" : "h1";
  return (
    <section className="flex max-w-[820px] flex-col gap-4">
      {block.eyebrow ? (
        <span className="text-13 text-accent font-mono">{block.eyebrow}</span>
      ) : null}
      <Title className="font-heading text-52 text-fg max-sm:text-40 m-0 leading-[1.1] font-bold">
        {block.title}
      </Title>
      {block.lead ? <p className="text-18 text-subtle m-0 leading-[1.7]">{block.lead}</p> : null}
    </section>
  );
}

const headingClass = {
  2: "font-heading text-32 text-fg m-0 font-bold",
  3: "font-heading text-24 text-fg m-0 font-semibold",
} as const;

/** Docs.dc.html: 24px section titles; the level below is not on the board (19px). */
const readingHeadingClass = {
  2: "font-heading text-24 text-fg m-0 font-semibold leading-[1.3] wrap-anywhere",
  3: "font-heading text-19 text-fg m-0 font-semibold leading-[1.35] wrap-anywhere",
} as const;

function Heading({ block, id }: { block: PageHeadingBlock; id?: string }) {
  const Tag = block.level === 3 ? "h3" : "h2";
  return (
    <Tag id={id} className={headingClass[block.level === 3 ? 3 : 2]}>
      {block.text}
    </Tag>
  );
}

/**
 * A heading of a text with its anchor and a "#" link to it, which appears on hover and on
 * keyboard focus (always on a touch screen). The link stands next to the heading, not in it, so
 * the heading's name stays its text.
 */
function ReadingHeading({
  block,
  id,
  label,
}: {
  block: PageHeadingBlock;
  id?: string;
  label?: string;
}) {
  const level = block.level === 3 ? 3 : 2;
  const Tag = level === 3 ? "h3" : "h2";
  return (
    <div
      data-block="heading"
      className={cn("group flex items-baseline gap-2", level === 2 ? "mt-4" : "mt-1")}
    >
      {/* A little air above a heading that an anchor opens. */}
      <Tag id={id} className={cn(readingHeadingClass[level], "scroll-mt-6")}>
        {block.text}
      </Tag>
      {id && label ? (
        <a
          href={`#${id}`}
          aria-label={`${label}: ${block.text}`}
          className="touch-target text-subtle hover:text-accent font-mono opacity-0 group-hover:opacity-100 focus-visible:opacity-100 print:hidden [@media(hover:none)]:opacity-100"
        >
          #
        </a>
      ) : null}
    </div>
  );
}

function RichText({
  nodes,
  look,
}: {
  nodes: PageRichTextNode[];
  look: Reading["look"] | "inherit";
}) {
  // In a text the paragraph takes the column's size and colour (Docs.dc.html: 16px, 1.75).
  const tone = look === "page" ? "text-16 text-subtle leading-[1.7]" : "";
  return nodes.map((node, i) => {
    if (node.kind === "p") {
      return (
        <p key={i} className={cn("m-0", tone)}>
          <Inline content={node.content} />
        </p>
      );
    }
    const List = node.kind === "ol" ? "ol" : "ul";
    return (
      <List
        key={i}
        className={cn(
          "m-0 flex flex-col gap-2 pl-6",
          tone,
          node.kind === "ol" ? "list-decimal" : "list-disc",
        )}
      >
        {node.items.map((item, j) => (
          <li key={j}>
            <Inline content={item} />
          </li>
        ))}
      </List>
    );
  });
}

function Picture({
  block,
  mediaUrl,
  look = "page",
}: {
  block: PageImageBlock;
  mediaUrl?: MediaUrl;
  look?: Reading["look"];
}) {
  const src = mediaUrl ? mediaUrl(block.mediaId) : block.mediaUrl;
  if (!src) return null;
  const caption = block.caption ? (
    <figcaption className="text-14 text-subtle">{block.caption}</figcaption>
  ) : null;
  if (look === "reading") {
    // The API does not say how large an upload is, and an image that takes its room only once
    // it has loaded pushes the text below it down under the reader. So in a text the image gets
    // a 16:9 box before it loads and is fitted into it whole, never cropped.
    return (
      <figure data-block="image" className="m-0 flex break-inside-avoid flex-col gap-3">
        <div className="rounded-card border-line bg-code aspect-video w-full overflow-hidden border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={block.alt}
            loading="lazy"
            decoding="async"
            className="size-full object-contain"
          />
        </div>
        {caption}
      </figure>
    );
  }
  return (
    <figure className="m-0 flex flex-col gap-3">
      {/* An uploaded file of unknown size, served by the API: next/image has nothing to add. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={block.alt}
        loading="lazy"
        decoding="async"
        className="rounded-card border-line h-auto max-w-full self-start border"
      />
      {caption}
    </figure>
  );
}

const blockBar =
  "border-line text-12 text-subtle flex min-h-11 items-center justify-between gap-3 border-b px-4 font-mono";
const blockPre =
  "text-14 text-body m-0 overflow-x-auto p-5 font-mono leading-[1.7] print:overflow-visible print:whitespace-pre-wrap print:wrap-anywhere";

/**
 * Code with its file name or language and a copy button. The text keeps its line breaks and
 * indentation; a long line scrolls inside the box (it wraps on paper). No colouring: the repo
 * has no highlighter and a text does not need one to be read.
 */
function Code({ block, labels }: { block: PageCodeBlock; labels: ReadingLabels }) {
  return (
    <figure
      data-block="code"
      className="border-line bg-code m-0 flex min-w-0 flex-col rounded-md border"
    >
      <figcaption className={blockBar}>
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          {block.filename ? (
            <span className="text-body wrap-anywhere">{block.filename}</span>
          ) : null}
          <span className="uppercase">{block.language}</span>
        </span>
        <CopyText
          text={block.text}
          label={labels.copy}
          copiedLabel={labels.copied}
          name={labels.copyCode}
        />
      </figcaption>
      {/* Scrollable region: keyboard users need focus to scroll it. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre tabIndex={0} className={blockPre}>
        <code>{block.text}</code>
      </pre>
    </figure>
  );
}

/**
 * A terminal session: commands after the prompt, output dimmer. The prompt is not part of a
 * selection, and the copy button takes the commands without the output.
 */
function Terminal({ block, labels }: { block: PageTerminalBlock; labels: ReadingLabels }) {
  const prompt = block.prompt || "$";
  return (
    <figure
      data-block="terminal"
      className="border-line bg-code m-0 flex min-w-0 flex-col rounded-md border"
    >
      <figcaption className={blockBar}>
        <span className="uppercase">{labels.terminal}</span>
        <CopyText
          text={terminalCommands(block)}
          label={labels.copy}
          copiedLabel={labels.copied}
          name={labels.copyCommands}
        />
      </figcaption>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre tabIndex={0} className={blockPre}>
        {block.lines.map((line, i) =>
          line.kind === "command" ? (
            <span key={i} data-line="command" className="text-fg block min-h-[1.7em]">
              <span aria-hidden="true" className="text-green-light select-none">
                {prompt}{" "}
              </span>
              {line.text}
            </span>
          ) : (
            <span key={i} data-line="output" className="text-subtle block min-h-[1.7em]">
              {line.text}
            </span>
          ),
        )}
      </pre>
    </figure>
  );
}

const calloutClass: Record<PageCalloutVariant, string> = {
  // Docs.dc.html draws the note; the other two follow it in the warning and danger colours.
  note: "border-line-accent bg-accent-soft text-accent-pale-alt",
  warning: "border-line-warning bg-warning-soft text-warning-pale",
  security: "border-line-danger bg-danger-soft text-danger-light",
};

function Callout({ block, labels }: { block: PageCalloutBlock; labels: ReadingLabels }) {
  const variant = block.variant in calloutClass ? block.variant : "note";
  return (
    <div
      role="note"
      data-block="callout"
      data-variant={variant}
      className={cn(
        "text-15 flex break-inside-avoid flex-col gap-2 rounded-md border px-[18px] py-4 leading-[1.7]",
        calloutClass[variant],
      )}
    >
      <p className="m-0 flex flex-wrap items-baseline gap-x-2">
        <span className="text-12 font-mono font-semibold tracking-wide uppercase">
          {labels.callout[variant]}
        </span>
        {block.title ? <strong className="text-fg font-semibold">{block.title}</strong> : null}
      </p>
      <RichText nodes={block.nodes} look="inherit" />
    </div>
  );
}

/** A table that scrolls sideways inside its own box, so a narrow screen keeps its width. */
function Table({ block, labels }: { block: PageTableBlock; labels: ReadingLabels }) {
  return (
    <figure data-block="table" className="m-0 flex min-w-0 flex-col gap-2">
      <div
        role="region"
        aria-label={block.caption || labels.table}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="border-line overflow-x-auto rounded-md border print:overflow-visible"
      >
        <table className="text-14 w-full border-collapse text-left leading-[1.6]">
          <thead>
            <tr>
              {block.header.map((cell, i) => (
                <th
                  key={i}
                  scope="col"
                  className="border-line bg-surface text-fg border-b px-4 py-2.5 font-semibold whitespace-nowrap"
                >
                  <Inline content={cell} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => (
              <tr key={i} className="border-line border-b last:border-b-0">
                {row.map((cell, j) => (
                  <td key={j} className="text-body px-4 py-2.5 align-top">
                    <Inline content={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {block.caption ? (
        <figcaption className="text-14 text-subtle">{block.caption}</figcaption>
      ) : null}
    </figure>
  );
}

/** A card in a text that leads somewhere: a quiz, a lab, a visual lesson, a video. */
function EmbedCard({
  type,
  kind,
  title,
  href,
  action,
}: {
  type: string;
  kind: string;
  title?: string | null;
  href?: string;
  action: string;
}) {
  return (
    <div
      data-block={type}
      className="rounded-card border-line bg-card flex break-inside-avoid flex-wrap items-center justify-between gap-4 border p-5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-12 text-subtle font-mono font-semibold uppercase">{kind}</span>
        {title ? (
          <span className="text-17 text-fg font-semibold wrap-anywhere">{title}</span>
        ) : null}
      </div>
      {href && isSafeHref(href) ? (
        <SafeLink
          href={href}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "px-[19px]")}
        >
          {action}
        </SafeLink>
      ) : null}
    </div>
  );
}

/**
 * The place of a visual lesson inside a text. Until the visual renderer is given to
 * `ReadingBlocks` (`renderVisual`), it is a card with the lesson's title and a link to it.
 */
export function VisualLessonSlot({
  block,
  labels,
  href,
}: {
  block: PageVisualBlock;
  labels: Pick<ReadingLabels, "visual" | "visualOpen">;
  href?: string;
}) {
  return (
    <EmbedCard
      type="visual"
      kind={labels.visual}
      title={block.title}
      href={href}
      action={labels.visualOpen}
    />
  );
}

/**
 * A video: framed when the app knows the player of its address (`videoEmbed`), else a card with
 * a link. The frame's box has the 16:9 shape before anything loads, so the text does not move.
 */
function Video({
  block,
  reading,
}: {
  block: PageVideoBlock;
  reading: Reading & { labels: ReadingLabels };
}) {
  const { labels, links, videoEmbed } = reading;
  const url = block.embedUrl ?? block.url;
  const src = url && url.startsWith("https://") && isSafeHref(url) ? videoEmbed?.(url) : null;
  if (src) {
    return (
      <div
        data-block="video"
        className="border-line bg-code relative aspect-video overflow-hidden rounded-md border print:hidden"
      >
        <iframe
          title={labels.video}
          src={src}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      </div>
    );
  }
  return (
    <EmbedCard
      type="video"
      kind={labels.video}
      href={links?.video?.(block) ?? (url?.startsWith("https://") ? url : undefined)}
      action={labels.videoOpen}
    />
  );
}

function Tabs({ block, reading }: { block: PageTabsBlock; reading: Reading }) {
  return (
    <div data-block="tabs" className="min-w-0">
      <BlockTabs
        tabs={block.tabs.map((tab) => ({
          label: tab.label,
          content: tab.blocks
            // No tabs in tabs (the API refuses them too).
            .filter(
              (inner): inner is ReadingBlock => isReadingBlock(inner) && inner.type !== "tabs",
            )
            .map((inner, i) => (
              <Block key={i} block={inner} reading={{ ...reading, ids: undefined }} />
            )),
        }))}
      />
    </div>
  );
}

/** One block of the reading set. */
function Block({ block, reading }: { block: ReadingBlock; reading: Reading }) {
  const { labels, look } = reading;
  switch (block.type) {
    case "heading":
      return look === "page" ? (
        <Heading block={block} id={reading.ids?.get(block)} />
      ) : (
        <ReadingHeading block={block} id={reading.ids?.get(block)} label={labels?.headingLink} />
      );
    case "richText":
      return <RichText nodes={block.nodes} look={look} />;
    case "image":
      return <Picture block={block} mediaUrl={reading.mediaUrl} look={look} />;
  }
  // The other blocks say something in the page's language.
  if (!labels) return null;
  switch (block.type) {
    case "code":
      return <Code block={block} labels={labels} />;
    case "terminal":
      return <Terminal block={block} labels={labels} />;
    case "callout":
      return <Callout block={block} labels={labels} />;
    case "table":
      return <Table block={block} labels={labels} />;
    case "tabs":
      return <Tabs block={block} reading={reading} />;
    case "quiz":
      return (
        <EmbedCard
          type="quiz"
          kind={labels.quiz}
          title={block.title}
          href={reading.links?.quiz?.(block)}
          action={labels.quizOpen}
        />
      );
    case "labLink":
      return (
        <EmbedCard
          type="labLink"
          kind={labels.lab}
          title={block.label || block.title || block.templateId}
          href={reading.links?.lab?.(block)}
          action={labels.labOpen}
        />
      );
    case "visual":
      return reading.renderVisual ? (
        <div data-block="visual">{reading.renderVisual(block)}</div>
      ) : (
        <VisualLessonSlot block={block} labels={labels} href={reading.links?.visual?.(block)} />
      );
    case "video":
      return <Video block={block} reading={{ ...reading, labels }} />;
  }
}

/**
 * The text of a lesson or a docs page drawn from its blocks (step 21 contract, section 1), in
 * the Docs board's look: the lesson page, the docs page and the editors' previews use this one
 * renderer. Every text is a React text node, never HTML; a link gets an `href` only when
 * `isSafeHref` accepts it. Headings get their anchors (`pageOutline` lists the same ones).
 * Blocks of another set (hero, cards, …) are left out.
 */
export function ReadingBlocks({
  blocks,
  labels,
  links,
  mediaUrl,
  videoEmbed,
  renderVisual,
  lang,
  className,
}: {
  blocks: readonly PageBlock[];
  labels: ReadingLabels;
  links?: ReadingLinks;
  /** As in `PageBlocks`. */
  mediaUrl?: MediaUrl;
  videoEmbed?: Reading["videoEmbed"];
  renderVisual?: Reading["renderVisual"];
  /** The language of the content, when it is not the page's (the Uzbek fallback). */
  lang?: string;
  className?: string;
}) {
  if (blocks.length === 0) return null;
  const ids = headingIds(blocks);
  const reading: Reading = {
    labels,
    links,
    mediaUrl,
    videoEmbed,
    renderVisual,
    ids,
    look: "reading",
  };
  return (
    <div lang={lang} data-reading="" className={cn("flex min-w-0 flex-col gap-5", className)}>
      {blocks.filter(isReadingBlock).map((block, i) => (
        <Block key={i} block={block} reading={reading} />
      ))}
    </div>
  );
}

function Cards({ block }: { block: PageCardsBlock }) {
  // Under the block's own title the cards are one level lower.
  const ItemTitle = block.title ? "h3" : "h2";
  const list = (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-5 p-0">
      {block.items.map((item, i) => (
        <li key={i} className={`flex flex-col gap-2.5 ${card}`}>
          <ItemTitle className="font-heading text-20 text-fg m-0 font-semibold">
            {item.title}
          </ItemTitle>
          <p className="text-15 text-subtle m-0 leading-[1.6]">{item.text}</p>
        </li>
      ))}
    </ul>
  );
  if (!block.title) return list;
  return (
    <section className="flex flex-col gap-6">
      <h2 className={headingClass[2]}>{block.title}</h2>
      {list}
    </section>
  );
}

function Stats({ block }: { block: PageStatsBlock }) {
  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-5">
      {block.items.map((item, i) => (
        <div
          key={i}
          className="rounded-card border-line-strong bg-surface flex flex-col gap-1.5 border px-5 py-[18px]"
        >
          <dt className="text-13 text-subtle">{item.label}</dt>
          <dd className="font-heading text-26 text-fg m-0 font-bold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Cta({ block }: { block: PageCtaBlock }) {
  return (
    <section className="rounded-card-large border-line bg-surface flex flex-col items-start gap-4 border p-10 max-sm:p-6">
      <h2 className={headingClass[2]}>{block.title}</h2>
      {block.text ? <p className="text-16 text-subtle m-0 leading-[1.6]">{block.text}</p> : null}
      {isSafeHref(block.href) ? (
        <SafeLink
          href={block.href}
          className={cn(buttonVariants({ variant: "gradient", size: "lg" }), "min-h-12 py-0")}
        >
          {block.buttonLabel}
        </SafeLink>
      ) : null}
    </section>
  );
}

function TeamMember({
  block,
  labels,
  mediaUrl,
}: {
  block: PageTeamMemberBlock;
  labels: PageBlocksLabels;
  mediaUrl?: MediaUrl;
}) {
  const photo = !block.photoMediaId
    ? undefined
    : mediaUrl
      ? mediaUrl(block.photoMediaId)
      : block.photoUrl;
  const links = block.links?.filter((link) => isSafeHref(link.href)) ?? [];
  return (
    <li className={`flex flex-col items-center gap-3 text-center ${card}`}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={block.photoAlt ?? ""}
          loading="lazy"
          decoding="async"
          className="size-24 rounded-full object-cover"
        />
      ) : (
        <span className="bg-line-accent text-12 text-accent-pale flex size-24 items-center justify-center rounded-full">
          {labels.photo}
        </span>
      )}
      <span className="text-17 text-fg font-semibold">{block.name}</span>
      <span className="text-14 text-subtle">{block.role}</span>
      {block.bio ? <p className="text-14 text-subtle m-0 leading-[1.6]">{block.bio}</p> : null}
      {links.length > 0 ? (
        <ul className="text-14 m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0">
          {links.map((link, i) => (
            <li key={i}>
              <SafeLink href={link.href} className="text-accent underline underline-offset-2">
                {link.label}
              </SafeLink>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * An editable page (About) drawn from its blocks: the public page and the admin preview use this
 * one renderer. Texts are React text nodes, never HTML; a link gets an `href` only when
 * `isSafeHref` accepts it. Blocks are 72px apart, as the sections of About.dc.html.
 */
export function PageBlocks({
  blocks,
  labels,
  mediaUrl,
  lang,
  heroLevel = 1,
  idPrefix = "page-block",
  className,
}: {
  blocks: readonly PageBlock[];
  labels: PageBlocksLabels;
  /**
   * Where the app serves an uploaded image. Without it the block's own `mediaUrl` is used, which
   * is a path on the API's origin.
   */
  mediaUrl?: MediaUrl;
  /** 2 where the page around has its own `h1` (the admin preview). */
  heroLevel?: 1 | 2;
  /** The language of the content, when it is not the page's (the Uzbek fallback). */
  lang?: string;
  idPrefix?: string;
  className?: string;
}) {
  if (blocks.length === 0) return null;
  return (
    <div lang={lang} className={cn("flex flex-col gap-[72px]", className)}>
      {groupPageBlocks(blocks).map((group) => {
        const key = group.index;
        if (group.kind === "team") {
          const id = `${idPrefix}-${group.index}`;
          const grid = (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-5 p-0">
              {group.members.map((member, i) => (
                <TeamMember key={i} block={member} labels={labels} mediaUrl={mediaUrl} />
              ))}
            </ul>
          );
          if (!group.heading) return <Fragment key={key}>{grid}</Fragment>;
          return (
            <section key={key} aria-labelledby={id} className="flex flex-col gap-6">
              <Heading block={group.heading} id={id} />
              {grid}
            </section>
          );
        }
        if (group.kind === "prose") {
          return (
            <div key={key} className="flex max-w-[820px] flex-col gap-5">
              {group.blocks.map((block, i) => (
                <Block
                  key={i}
                  block={block}
                  reading={{ labels: labels.reading, mediaUrl, look: "page" }}
                />
              ))}
            </div>
          );
        }
        const { block } = group;
        switch (block.type) {
          case "hero":
            return <Hero key={key} block={block} level={heroLevel} />;
          case "cards":
            return <Cards key={key} block={block} />;
          case "stats":
            return <Stats key={key} block={block} />;
          case "cta":
            return <Cta key={key} block={block} />;
        }
      })}
    </div>
  );
}

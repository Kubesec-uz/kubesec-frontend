import { Fragment, type ReactNode } from "react";
import { cn } from "../lib/cn";
import {
  groupPageBlocks,
  type PageBlock,
  type PageCardsBlock,
  type PageCtaBlock,
  type PageHeadingBlock,
  type PageHeroBlock,
  type PageImageBlock,
  type PageInline,
  type PageRichTextBlock,
  type PageStatsBlock,
  type PageTeamMemberBlock,
} from "../lib/page-blocks";
import { isSafeHref, isSitePath } from "../lib/safe-href";
import { buttonVariants } from "./button";
import { AppLink } from "./navigation";

export type PageBlocksLabels = {
  /** In the circle of a team member without a photo ("Rasm"). */
  photo: string;
};

type MediaUrl = (mediaId: string) => string | undefined;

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

function Heading({ block, id }: { block: PageHeadingBlock; id?: string }) {
  const Tag = block.level === 3 ? "h3" : "h2";
  return (
    <Tag id={id} className={headingClass[block.level === 3 ? 3 : 2]}>
      {block.text}
    </Tag>
  );
}

function RichText({ block }: { block: PageRichTextBlock }) {
  return block.nodes.map((node, i) => {
    if (node.kind === "p") {
      return (
        <p key={i} className="text-16 text-subtle m-0 leading-[1.7]">
          <Inline content={node.content} />
        </p>
      );
    }
    const List = node.kind === "ol" ? "ol" : "ul";
    return (
      <List
        key={i}
        className={cn(
          "text-16 text-subtle m-0 flex flex-col gap-2 pl-6 leading-[1.7]",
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

function Picture({ block, mediaUrl }: { block: PageImageBlock; mediaUrl?: MediaUrl }) {
  const src = mediaUrl ? mediaUrl(block.mediaId) : block.mediaUrl;
  if (!src) return null;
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
      {block.caption ? (
        <figcaption className="text-14 text-subtle">{block.caption}</figcaption>
      ) : null}
    </figure>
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
              {group.blocks.map((block, i) => {
                switch (block.type) {
                  case "heading":
                    return <Heading key={i} block={block} />;
                  case "richText":
                    return <RichText key={i} block={block} />;
                  case "image":
                    return <Picture key={i} block={block} mediaUrl={mediaUrl} />;
                }
              })}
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

import type { Schemas } from "@kubesec/api-client";
import { Link } from "@/i18n/navigation";
import { Fragment } from "react";
import { CONTENT_LANG, type ContentLang } from "@/lib/content-lang";

function InlineText({ content }: { content: Schemas["Inline"][] }) {
  return content.map((part, i) =>
    typeof part === "string" ? (
      <Fragment key={i}>{part}</Fragment>
    ) : "code" in part ? (
      <code key={i} className="text-accent-hover font-mono">
        {part.code}
      </code>
    ) : (
      // Underlined: inside text the link colour alone is not distinguishable enough (WCAG 1.4.1).
      <Link key={i} href={part.href} className="underline underline-offset-2">
        {part.text}
      </Link>
    ),
  );
}

/**
 * The text of a tutorial or a text lesson (Docs.dc.html), user content: each block says its
 * language (`lang`, Uzbek unless the API says otherwise).
 */
export function DocBlocks({
  blocks,
  lang = CONTENT_LANG,
}: {
  blocks: Schemas["DocBlock"][];
  lang?: ContentLang;
}) {
  return blocks.map((block, i) => {
    switch (block.type) {
      case "h2":
        return (
          <h2
            key={i}
            id={block.id}
            lang={lang}
            className="font-heading text-24 text-fg m-0 mt-4 scroll-mt-6 font-semibold"
          >
            {block.text}
          </h2>
        );
      case "code":
        return (
          <pre
            key={i}
            // Scrollable region: keyboard users need focus to scroll it.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className="border-line bg-code text-14 text-body m-0 overflow-x-auto rounded-md border p-5 font-mono leading-[1.7]"
          >
            {block.text}
          </pre>
        );
      case "p":
        return (
          <p key={i} lang={lang} className="m-0">
            <InlineText content={block.content} />
          </p>
        );
      case "callout":
        return (
          <p
            key={i}
            lang={lang}
            className="border-line-accent bg-accent-soft text-15 text-accent-pale-alt m-0 rounded-md border px-[18px] py-4"
          >
            <InlineText content={block.content} />
          </p>
        );
    }
  });
}

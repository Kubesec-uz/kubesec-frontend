import { Fragment, type ReactNode } from "react";
import { CONTENT_LANG, type ContentLang } from "@/lib/content-lang";

/**
 * The `<content>` tag of a message that holds user content in a sentence ("Muddat:
 * <content>{title}</content> · {date}"): the title keeps its own language (WCAG 3.1.2).
 */
export function inLang(lang: ContentLang = CONTENT_LANG) {
  return function InLang(chunks: ReactNode) {
    return <span lang={lang}>{chunks}</span>;
  };
}

/** Parts of a meta line ("[name] · [group] · 12 talaba"), empty ones left out. */
export function DotList({ items }: { items: ReactNode[] }) {
  const shown = items.filter((item) => item != null && item !== false && item !== "");
  return (
    <>
      {shown.map((item, i) => (
        <Fragment key={i}>
          {i > 0 ? " · " : null}
          {item}
        </Fragment>
      ))}
    </>
  );
}

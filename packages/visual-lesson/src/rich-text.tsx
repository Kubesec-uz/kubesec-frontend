import type { ReactNode } from "react";
import type { RichInline, RichNode } from "./types.ts";

/** The API's rule for a link in a text (`is_safe_href`); anything else is shown as plain text. */
export function isSafeHref(href: string): boolean {
  const known = ["https://", "http://", "mailto:", "#"].some((prefix) => href.startsWith(prefix));
  const sitePath = href.startsWith("/") && !href.startsWith("//");
  if (!known && !sitePath) return false;
  for (const char of href) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f) || char === "\\") return false;
  }
  return true;
}

function Inline({ value }: { value: RichInline }): ReactNode {
  if (typeof value === "string") return value;
  let node: ReactNode = value.text;
  if (value.code) {
    node = (
      <code className="bg-code text-13 text-body-alt rounded-xs px-1 py-0.5 font-mono">{node}</code>
    );
  }
  if (value.bold) node = <strong className="text-fg font-semibold">{node}</strong>;
  if (value.italic) node = <em>{node}</em>;
  if (value.href && isSafeHref(value.href)) {
    const outside = /^https?:\/\//.test(value.href);
    node = (
      <a
        href={value.href}
        className="text-accent hover:text-accent-hover underline underline-offset-2"
        {...(outside ? { rel: "noopener noreferrer", target: "_blank" } : {})}
      >
        {node}
      </a>
    );
  }
  return node;
}

const line = (content: RichInline[]) => content.map((value, i) => <Inline key={i} value={value} />);

/** Paragraphs and lists of a step's text. */
export function RichText({ nodes }: { nodes: RichNode[] }) {
  return (
    <>
      {nodes.map((node, i) => {
        if (node.kind === "p") {
          return (
            <p key={i} className="m-0">
              {line(node.content)}
            </p>
          );
        }
        const List = node.kind;
        return (
          <List
            key={i}
            className={
              node.kind === "ul"
                ? "m-0 flex list-disc flex-col gap-1.5 pl-5"
                : "m-0 flex list-decimal flex-col gap-1.5 pl-5"
            }
          >
            {node.items.map((item, j) => (
              <li key={j}>{line(item)}</li>
            ))}
          </List>
        );
      })}
    </>
  );
}

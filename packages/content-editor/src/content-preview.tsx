import type { Schemas } from "@kubesec/api-client";
import { PageBlocks } from "@kubesec/ui";
import { PAGE_BLOCK_TYPES, type PageBlock as RenderedBlock } from "@kubesec/ui/page-blocks";
import { fromEditor, type EditorBlock } from "./blocks";
import { fill, type EditorMessages } from "./messages";

type Block = Schemas["PageBlock"];
type Run =
  | { kind: "drawn"; at: number; blocks: RenderedBlock[] }
  | { kind: "later"; at: number; block: Block };

/** The types the shared renderer draws today; the list grows with the renderer. */
const DRAWN: ReadonlySet<string> = new Set(PAGE_BLOCK_TYPES);
const isDrawn = (block: Block): block is Block & RenderedBlock => DRAWN.has(block.type);

/** Blocks the renderer draws, kept together so it can group them, and the others one by one. */
function runs(blocks: readonly Block[]): Run[] {
  const out: Run[] = [];
  blocks.forEach((block, at) => {
    const last = out.at(-1);
    if (!isDrawn(block)) out.push({ kind: "later", at, block });
    else if (last?.kind === "drawn") last.blocks.push(block);
    else out.push({ kind: "drawn", at, blocks: [block] });
  });
  return out;
}

/**
 * Blocks as readers will see them: the same <PageBlocks> the public site uses. Not a Client
 * Component of its own, so a server page can draw a stored revision with it. A block type
 * that renderer does not draw yet (the reader's blocks of step 21 arrive with the reading
 * pages) gets a neutral box that names it, so the order of the text can still be checked.
 */
export function BlocksView({
  blocks,
  lang,
  mediaUrl,
  messages,
  idPrefix,
}: {
  blocks: readonly Block[];
  lang: string;
  mediaUrl: (mediaId: string) => string;
  messages: Pick<EditorMessages, "preview" | "types">;
  idPrefix: string;
}) {
  return (
    <div lang={lang} className="flex min-w-0 flex-col gap-6">
      {runs(blocks).map((run) =>
        run.kind === "drawn" ? (
          <PageBlocks
            key={run.at}
            blocks={run.blocks}
            lang={lang}
            mediaUrl={mediaUrl}
            // The word in the empty photo circle is the public site's, in the page's language.
            labels={{ photo: messages.preview.photo[lang] ?? "" }}
            heroLevel={2}
            idPrefix={`${idPrefix}-${run.at}`}
          />
        ) : (
          <p
            key={run.at}
            data-later={run.block.type}
            className="border-line-strong text-14 text-muted m-0 rounded-lg border border-dashed px-4 py-3"
          >
            {fill(messages.preview.later, { type: messages.types[run.block.type] })}
          </p>
        ),
      )}
    </div>
  );
}

/** The text as readers will see it, fed with what is in the form right now (saved or not). */
export function ContentPreview({
  blocks,
  lang,
  mediaUrl,
  messages,
  titleId = "page-preview-title",
}: {
  blocks: readonly EditorBlock[];
  lang: string;
  mediaUrl: (mediaId: string) => string;
  messages: Pick<EditorMessages, "preview" | "types">;
  titleId?: string;
}) {
  const t = messages.preview;
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-3.5">
      <h2 id={titleId} className="font-heading text-20 text-fg m-0 font-semibold">
        {t.title}
      </h2>
      {blocks.length === 0 ? (
        <p className="text-14 text-muted m-0">{t.empty}</p>
      ) : (
        <div className="border-line-strong bg-base rounded-lg border p-6">
          <BlocksView
            blocks={fromEditor(blocks)}
            lang={lang}
            mediaUrl={mediaUrl}
            messages={messages}
            idPrefix="preview-block"
          />
        </div>
      )}
    </section>
  );
}

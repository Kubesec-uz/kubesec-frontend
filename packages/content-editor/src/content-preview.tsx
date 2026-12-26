import type { Schemas } from "@kubesec/api-client";
import { PageBlocks, ReadingBlocks, VisualLessonSlot } from "@kubesec/ui";
import type { ReactNode } from "react";
import { fromEditor, type EditorBlock } from "./blocks";
import type { EditorMessages } from "./messages";
import type { Reference } from "./tools";

type Block = Schemas["PageBlock"];
/**
 * Draws a visual lesson in place (the screen's own renderer). `undefined` for one it cannot
 * draw: that block is then the card every other screen gets.
 */
export type RenderVisual = (block: Extract<Block, { type: "visual" }>) => ReactNode | undefined;
/** `page`: the About page's look; `reading`: the look of a lesson's text and of a docs page. */
export type PreviewLook = "page" | "reading";

/**
 * Blocks as readers will see them, drawn by the renderer the public site uses (`@kubesec/ui`):
 * <PageBlocks> for the About page, <ReadingBlocks> for a lesson or a docs page. Not a Client
 * Component of its own, so a server page can draw a stored revision with it. The cards of a
 * text (quiz, lab, visual lesson, video) are drawn without their buttons: where they lead is
 * the public site's business.
 */
export function BlocksView({
  blocks,
  lang,
  mediaUrl,
  messages,
  idPrefix,
  look = "page",
  renderVisual,
}: {
  blocks: readonly Block[];
  lang: string;
  mediaUrl: (mediaId: string) => string;
  messages: Pick<EditorMessages, "preview">;
  idPrefix: string;
  look?: PreviewLook;
  renderVisual?: RenderVisual;
}) {
  // The renderer's own words are the public site's, in the language of the text.
  const reading = messages.preview.reading[lang];
  if (look === "reading" && reading) {
    return (
      <ReadingBlocks
        blocks={blocks}
        lang={lang}
        mediaUrl={mediaUrl}
        labels={reading}
        renderVisual={
          renderVisual
            ? (block) => renderVisual(block) ?? <VisualLessonSlot block={block} labels={reading} />
            : undefined
        }
      />
    );
  }
  return (
    <PageBlocks
      blocks={blocks}
      lang={lang}
      mediaUrl={mediaUrl}
      labels={{ photo: messages.preview.photo[lang] ?? "", reading }}
      heroLevel={2}
      idPrefix={idPrefix}
    />
  );
}

type Names = { quizzes?: readonly Reference[]; labs?: readonly Reference[] };

/**
 * The form's blocks with the names of what they point at. A stored text gets the title of a quiz
 * or a lab from the API; the form only has the id, and the pickers' lists know its name.
 */
function named(blocks: Block[], names: Names): Block[] {
  const titleOf = (list: readonly Reference[] | undefined, id: string) =>
    list?.find((item) => item.id === id)?.title;
  return blocks.map((block): Block => {
    if (block.type === "quiz") return { ...block, title: titleOf(names.quizzes, block.lessonId) };
    if (block.type === "labLink") return { ...block, title: titleOf(names.labs, block.templateId) };
    if (block.type === "tabs") {
      return {
        ...block,
        tabs: block.tabs.map((tab) => ({ ...tab, blocks: named(tab.blocks, names) })),
      };
    }
    return block;
  });
}

/** The text as readers will see it, fed with what is in the form right now (saved or not). */
export function ContentPreview({
  blocks,
  lang,
  mediaUrl,
  messages,
  look,
  names = {},
  titleId = "page-preview-title",
  renderVisual,
}: {
  blocks: readonly EditorBlock[];
  lang: string;
  mediaUrl: (mediaId: string) => string;
  messages: Pick<EditorMessages, "preview">;
  look?: PreviewLook;
  /** What the quiz and lab pickers offer, for the names on their cards. */
  names?: Names;
  titleId?: string;
  /** Visual lessons drawn in place, where the screen can (the web app's teacher area). */
  renderVisual?: RenderVisual;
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
            blocks={named(fromEditor(blocks), names)}
            lang={lang}
            mediaUrl={mediaUrl}
            messages={messages}
            idPrefix="preview-block"
            look={look}
            renderVisual={renderVisual}
          />
        </div>
      )}
    </section>
  );
}

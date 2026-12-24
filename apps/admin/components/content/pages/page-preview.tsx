"use client";

import { PageBlocks } from "@kubesec/ui";
import type { PageBlock as RenderedBlock } from "@kubesec/ui/page-blocks";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { fromEditor, type EditorBlock } from "@/lib/page-blocks";

/**
 * The page as readers will see it: the same <PageBlocks> the public site uses, fed with what is
 * in the form right now (saved or not).
 */
export function PagePreview({
  blocks,
  lang,
  mediaUrl,
}: {
  blocks: readonly EditorBlock[];
  lang: Locale;
  mediaUrl: (mediaId: string) => string;
}) {
  const t = useTranslations("pages.preview");
  return (
    <section aria-labelledby="page-preview-title" className="flex flex-col gap-3.5">
      <h2 id="page-preview-title" className="font-heading text-20 text-fg m-0 font-semibold">
        {t("title")}
      </h2>
      {blocks.length === 0 ? (
        <p className="text-14 text-muted m-0">{t("empty")}</p>
      ) : (
        <div className="border-line-strong bg-base rounded-lg border p-6">
          <PageBlocks
            blocks={fromEditor(blocks) as RenderedBlock[]}
            lang={lang}
            mediaUrl={mediaUrl}
            // The word in the empty photo circle is the public site's, in the page's language.
            labels={{ photo: t(`photo.${lang}`) }}
            heroLevel={2}
            idPrefix="preview-block"
          />
        </div>
      )}
    </section>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { MarkdownField } from "@/components/forms/markdown-field";
import { SelectField } from "@/components/forms/select-field";
import { SlugField, slugOf } from "@/components/forms/slug-field";
import { saveArticle } from "@/lib/actions/articles";
import { articleToText, textToArticle } from "@/lib/blocks";
import { outlineButton } from "@/lib/buttons";
import { text } from "@/lib/form";
import { ARTICLE_TAGS, pick } from "@/lib/options";
import { fromTashkent, toTashkent } from "@/lib/time";

/** What the pressed button does with the article's status. */
type Intent = "keep" | "draft" | "publish" | "schedule";

const publication = (form: FormData): Pick<Schemas["ArticlePatch"], "status" | "publishedAt"> => {
  const intent = text(form, "intent") as Intent;
  switch (intent) {
    case "draft":
      return { status: "draft" };
    case "publish":
      return { status: "published" };
    case "schedule":
      return { status: "scheduled", publishedAt: fromTashkent(text(form, "publishAt")) };
    case "keep":
      return {};
  }
};

/**
 * "Muharrir" of AdminContent.dc.html. Besides the design's title and text it has the other
 * fields an article needs (tag, author, excerpt) and the time of a scheduled publication.
 */
export function ArticleEditor({
  article: existing,
  slugFixed,
  author,
}: {
  article: Schemas["AdminArticleDetail"] | null;
  /** Readers may have the link to an article that was once public. */
  slugFixed: boolean;
  author: string;
}) {
  const t = useTranslations("content.editor");
  const tc = useTranslations("content");
  const article = existing?.article;
  const status = article?.status ?? "draft";
  return (
    <ActionForm
      save={async (form) => {
        if (text(form, "intent") === "schedule" && !text(form, "publishAt")) {
          return { ok: false, error: "validation", detail: t("noTime") };
        }
        return saveArticle(
          article?.id ?? null,
          {
            title: text(form, "title"),
            tag: pick(ARTICLE_TAGS, text(form, "tag")),
            authorName: text(form, "authorName"),
            excerpt: text(form, "excerpt"),
            blocks: textToArticle(text(form, "text")),
            ...slugOf(form),
          },
          publication(form),
        );
      }}
    >
      {(pending, submitter) => {
        // The pressed button spins; the others wait, disabled.
        const state = (intent: string) =>
          pending && submitter === intent
            ? { loading: true }
            : { loading: false, disabled: pending };
        return (
          <>
            <Field label={t("title")}>
              <Input
                lang={SOURCE_LANG}
                size="md"
                name="title"
                required
                maxLength={200}
                defaultValue={article?.title}
                placeholder={t("titlePlaceholder")}
                className="placeholder:text-body-alt"
              />
            </Field>
            <div className="flex flex-wrap gap-3.5">
              <SelectField
                name="tag"
                label={t("tag")}
                options={ARTICLE_TAGS}
                optionLabel={(tag) => tc(`tag.${tag}`)}
                defaultValue={article?.tag}
                className="flex-[1_1_220px]"
              />
              <Field label={t("author")} className="flex-[1_1_220px]">
                <Input
                  lang={SOURCE_LANG}
                  size="md"
                  name="authorName"
                  required
                  maxLength={100}
                  defaultValue={article?.authorName ?? author}
                />
              </Field>
            </div>
            <Field label={t("excerpt")} hint={t("excerptHint")}>
              <Textarea
                lang={SOURCE_LANG}
                name="excerpt"
                rows={2}
                maxLength={500}
                defaultValue={existing?.excerpt}
              />
            </Field>
            <MarkdownField
              name="text"
              tools={["h2", "code"]}
              rows={12}
              defaultValue={existing ? articleToText(existing.blocks) : undefined}
            />
            <SlugField defaultValue={article?.slug} fixed={slugFixed} />
            <div className="flex flex-wrap gap-2.5">
              {status === "draft" ? null : (
                <Button type="submit" name="intent" value="keep" {...state("keep")}>
                  {t("save")}
                </Button>
              )}
              <Button
                type="submit"
                name="intent"
                value="draft"
                {...state("draft")}
                {...outlineButton}
              >
                {status === "draft" ? t("saveDraft") : t("toDraft")}
              </Button>
              {status === "published" ? null : (
                <Button type="submit" name="intent" value="publish" {...state("publish")}>
                  {t("publish")}
                </Button>
              )}
            </div>
            {status === "published" ? null : (
              <div className="flex flex-wrap items-end gap-2.5">
                <Field label={t("publishAt")}>
                  <Input
                    size="md"
                    type="datetime-local"
                    name="publishAt"
                    defaultValue={
                      status === "scheduled" && article?.publishedAt
                        ? toTashkent(article.publishedAt)
                        : undefined
                    }
                  />
                </Field>
                <Button
                  type="submit"
                  name="intent"
                  value="schedule"
                  {...state("schedule")}
                  {...outlineButton}
                >
                  {t("schedule")}
                </Button>
              </div>
            )}
          </>
        );
      }}
    </ActionForm>
  );
}

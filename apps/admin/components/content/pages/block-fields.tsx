"use client";

import { Field, Input, Select, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Repeater } from "@/components/forms/repeater";
import {
  emptyCard,
  emptyLink,
  emptyStat,
  LIMITS,
  problemOf,
  type EditorBlock,
} from "@/lib/page-blocks";
import { ImageField } from "./image-field";
import { RichTextField } from "./rich-text-field";
import type { BlockTools } from "./tools";

/** One labelled text of a block: a line, or several with `rows`. */
function TextField({
  label,
  hint,
  value,
  onChange,
  max,
  required,
  rows,
  lang,
  error,
  type,
  className,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  required?: boolean;
  rows?: number;
  /** Absent for an address: it is not a text in the page's language. */
  lang?: string;
  error?: string;
  type?: "text" | "url";
  className?: string;
}) {
  const shared = {
    lang,
    value,
    maxLength: max,
    required,
    "aria-required": required,
    "aria-invalid": error ? true : undefined,
  } as const;
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {rows ? (
        <Textarea {...shared} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input
          {...shared}
          size="md"
          // An address may be a site path ("/courses"), which type="url" would refuse.
          type="text"
          inputMode={type === "url" ? "url" : undefined}
          autoCapitalize={type === "url" ? "none" : undefined}
          spellCheck={type === "url" ? false : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

/**
 * The fields of one block, by its type (contract 2.3). The parent keeps the value; `index` is the
 * block's place, which the check's findings are named by.
 */
export function BlockFields({
  block,
  index,
  onChange,
  tools,
}: {
  block: EditorBlock;
  index: number;
  onChange: (block: EditorBlock) => void;
  tools: BlockTools;
}) {
  const t = useTranslations("pages");
  const { lang } = tools;
  const error = (field: string) => {
    const problem = problemOf(tools.issues, index, field);
    return problem ? t(`problems.${problem}`) : undefined;
  };

  switch (block.type) {
    case "hero":
      return (
        <>
          <TextField
            label={t("fields.eyebrow")}
            value={block.eyebrow}
            onChange={(eyebrow) => onChange({ ...block, eyebrow })}
            max={LIMITS.eyebrow}
            lang={lang}
            error={error("eyebrow")}
          />
          <TextField
            label={t("fields.title")}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            required
            lang={lang}
            error={error("title")}
          />
          <TextField
            label={t("fields.lead")}
            value={block.lead}
            onChange={(lead) => onChange({ ...block, lead })}
            max={LIMITS.lead}
            rows={3}
            lang={lang}
            error={error("lead")}
          />
        </>
      );
    case "heading":
      return (
        <div className="flex flex-wrap gap-3.5">
          <Field label={t("fields.level")} className="flex-[0_1_200px]">
            <Select
              size="md"
              value={block.level}
              onChange={(event) =>
                onChange({ ...block, level: event.target.value === "3" ? 3 : 2 })
              }
            >
              <option value={2}>{t("fields.level2")}</option>
              <option value={3}>{t("fields.level3")}</option>
            </Select>
          </Field>
          <TextField
            label={t("fields.headingText")}
            value={block.text}
            onChange={(text) => onChange({ ...block, text })}
            max={LIMITS.headingText}
            required
            lang={lang}
            error={error("text")}
            className="flex-[1_1_280px]"
          />
        </div>
      );
    case "richText":
      return (
        <RichTextField
          value={block.source}
          onChange={(source) => onChange({ ...block, source })}
          lang={lang}
          error={error("source")}
        />
      );
    case "image":
      return (
        <>
          <ImageField
            label={t("fields.image")}
            mediaId={block.mediaId}
            onChange={(mediaId) => onChange({ ...block, mediaId })}
            tools={tools}
            error={error("mediaId")}
          />
          <TextField
            label={t("fields.alt")}
            hint={t("fields.altHint")}
            value={block.alt}
            onChange={(alt) => onChange({ ...block, alt })}
            max={LIMITS.alt}
            required
            lang={lang}
            error={error("alt")}
          />
          <TextField
            label={t("fields.caption")}
            value={block.caption}
            onChange={(caption) => onChange({ ...block, caption })}
            max={LIMITS.caption}
            lang={lang}
            error={error("caption")}
          />
        </>
      );
    case "teamMember":
      return (
        <>
          <div className="flex flex-wrap gap-3.5">
            <TextField
              label={t("fields.name")}
              value={block.name}
              onChange={(name) => onChange({ ...block, name })}
              max={LIMITS.name}
              required
              lang={lang}
              error={error("name")}
              className="flex-[1_1_220px]"
            />
            <TextField
              label={t("fields.role")}
              value={block.role}
              onChange={(role) => onChange({ ...block, role })}
              max={LIMITS.role}
              required
              lang={lang}
              error={error("role")}
              className="flex-[1_1_220px]"
            />
          </div>
          <TextField
            label={t("fields.bio")}
            value={block.bio}
            onChange={(bio) => onChange({ ...block, bio })}
            max={LIMITS.bio}
            rows={3}
            lang={lang}
            error={error("bio")}
          />
          <ImageField
            label={t("fields.photo")}
            mediaId={block.photoMediaId}
            onChange={(photoMediaId) => onChange({ ...block, photoMediaId })}
            tools={tools}
            removable
          />
          {block.photoMediaId ? (
            <TextField
              label={t("fields.photoAlt")}
              hint={t("fields.altHint")}
              value={block.photoAlt}
              onChange={(photoAlt) => onChange({ ...block, photoAlt })}
              max={LIMITS.alt}
              required
              lang={lang}
              error={error("photoAlt")}
            />
          ) : null}
          <Repeater
            label={t("fields.links")}
            items={block.links}
            onChange={(links) => onChange({ ...block, links })}
            itemLabel={(n) => t("fields.linkN", { n })}
            addLabel={t("fields.addLink")}
            empty={emptyLink}
            max={LIMITS.links}
          >
            {(link, change, i) => (
              <div className="flex flex-wrap gap-3.5">
                <TextField
                  label={t("fields.linkLabel")}
                  value={link.label}
                  onChange={(label) => change({ label })}
                  max={LIMITS.linkLabel}
                  required
                  lang={lang}
                  error={error(`links.${i}.label`)}
                  className="flex-[1_1_180px]"
                />
                <TextField
                  label={t("fields.href")}
                  hint={t("fields.hrefHint")}
                  value={link.href}
                  onChange={(href) => change({ href })}
                  max={LIMITS.href}
                  required
                  type="url"
                  error={error(`links.${i}.href`)}
                  className="flex-[1_1_260px]"
                />
              </div>
            )}
          </Repeater>
        </>
      );
    case "cards":
      return (
        <>
          <TextField
            label={t("fields.cardsTitle")}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            lang={lang}
            error={error("title")}
          />
          <Repeater
            label={t("fields.cards")}
            items={block.items}
            onChange={(items) => onChange({ ...block, items })}
            itemLabel={(n) => t("fields.cardN", { n })}
            addLabel={t("fields.addCard")}
            empty={emptyCard}
            max={LIMITS.cards}
          >
            {(item, change, i) => (
              <>
                <TextField
                  label={t("fields.title")}
                  value={item.title}
                  onChange={(title) => change({ title })}
                  max={LIMITS.cardTitle}
                  required
                  lang={lang}
                  error={error(`items.${i}.title`)}
                />
                <TextField
                  label={t("fields.text")}
                  value={item.text}
                  onChange={(text) => change({ text })}
                  max={LIMITS.cardText}
                  required
                  rows={2}
                  lang={lang}
                  error={error(`items.${i}.text`)}
                />
              </>
            )}
          </Repeater>
          <ListError text={error("items")} />
        </>
      );
    case "stats":
      return (
        <>
          <Repeater
            label={t("fields.stats")}
            items={block.items}
            onChange={(items) => onChange({ ...block, items })}
            itemLabel={(n) => t("fields.statN", { n })}
            addLabel={t("fields.addStat")}
            empty={emptyStat}
            max={LIMITS.stats}
          >
            {(item, change, i) => (
              <div className="flex flex-wrap gap-3.5">
                <TextField
                  label={t("fields.statValue")}
                  value={item.value}
                  onChange={(value) => change({ value })}
                  max={LIMITS.statValue}
                  required
                  lang={lang}
                  error={error(`items.${i}.value`)}
                  className="flex-[1_1_140px]"
                />
                <TextField
                  label={t("fields.statLabel")}
                  value={item.label}
                  onChange={(label) => change({ label })}
                  max={LIMITS.statLabel}
                  required
                  lang={lang}
                  error={error(`items.${i}.label`)}
                  className="flex-[2_1_220px]"
                />
              </div>
            )}
          </Repeater>
          <ListError text={error("items")} />
        </>
      );
    case "cta":
      return (
        <>
          <TextField
            label={t("fields.title")}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            required
            lang={lang}
            error={error("title")}
          />
          <TextField
            label={t("fields.text")}
            value={block.text}
            onChange={(text) => onChange({ ...block, text })}
            max={LIMITS.ctaText}
            rows={2}
            lang={lang}
            error={error("text")}
          />
          <div className="flex flex-wrap gap-3.5">
            <TextField
              label={t("fields.buttonLabel")}
              value={block.buttonLabel}
              onChange={(buttonLabel) => onChange({ ...block, buttonLabel })}
              max={LIMITS.buttonLabel}
              required
              lang={lang}
              error={error("buttonLabel")}
              className="flex-[1_1_180px]"
            />
            <TextField
              label={t("fields.href")}
              hint={t("fields.hrefHint")}
              value={block.href}
              onChange={(href) => onChange({ ...block, href })}
              max={LIMITS.href}
              required
              type="url"
              error={error("href")}
              className="flex-[1_1_260px]"
            />
          </div>
        </>
      );
  }
}

/** A problem of a whole list (none, or too many). */
function ListError({ text }: { text?: string }) {
  return text ? (
    <span role="alert" className="text-13 text-danger">
      {text}
    </span>
  ) : null;
}

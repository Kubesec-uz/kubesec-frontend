"use client";

import { Field, Select } from "@kubesec/ui";
import { emptyCard, emptyLink, emptyStat, LIMITS, problemOf, type EditorBlock } from "./blocks";
import { ImageField } from "./image-field";
import { fill } from "./messages";
import {
  CalloutFields,
  CodeFields,
  LabLinkFields,
  QuizFields,
  TableFields,
  TabsFields,
  TerminalFields,
  VideoFields,
  VisualFields,
} from "./reading-fields";
import { Repeater } from "./repeater";
import { RichTextField } from "./rich-text-field";
import { ListError, TextField } from "./text-field";
import type { BlockTools } from "./tools";

/**
 * The fields of one block, by its type (step 20 contract 2.3, step 21 contract 1). The parent keeps the value; `index` is the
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
  const { lang, messages } = tools;
  const m = messages.fields;
  const error = (field: string) => {
    const problem = problemOf(tools.issues, index, field);
    return problem ? messages.problems[problem] : undefined;
  };
  const shared = { onChange, tools, error };

  switch (block.type) {
    case "hero":
      return (
        <>
          <TextField
            label={m.eyebrow}
            value={block.eyebrow}
            onChange={(eyebrow) => onChange({ ...block, eyebrow })}
            max={LIMITS.eyebrow}
            lang={lang}
            error={error("eyebrow")}
          />
          <TextField
            label={m.title}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            required
            lang={lang}
            error={error("title")}
          />
          <TextField
            label={m.lead}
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
          <Field label={m.level} className="flex-[0_1_200px]">
            <Select
              size="md"
              value={block.level}
              onChange={(event) =>
                onChange({ ...block, level: event.target.value === "3" ? 3 : 2 })
              }
            >
              <option value={2}>{m.level2}</option>
              <option value={3}>{m.level3}</option>
            </Select>
          </Field>
          <TextField
            label={m.headingText}
            value={block.text}
            onChange={(text) => onChange({ ...block, text })}
            max={LIMITS.headingText}
            required
            lang={lang}
            error={error("text")}
            className="flex-[1_1_280px]"
          />
          {tools.anchors ? (
            <TextField
              label={m.anchor}
              hint={m.anchorHint}
              value={block.id}
              onChange={(id) => onChange({ ...block, id })}
              max={LIMITS.anchor}
              mono
              error={error("id")}
              className="flex-[1_1_100%]"
            />
          ) : null}
        </div>
      );
    case "richText":
      return (
        <RichTextField
          value={block.source}
          onChange={(source) => onChange({ ...block, source })}
          lang={lang}
          texts={messages.richText}
          error={error("source")}
        />
      );
    case "code":
      return <CodeFields block={block} {...shared} />;
    case "terminal":
      return <TerminalFields block={block} {...shared} />;
    case "callout":
      return <CalloutFields block={block} {...shared} />;
    case "table":
      return <TableFields block={block} {...shared} />;
    case "tabs":
      return <TabsFields block={block} index={index} {...shared} />;
    case "quiz":
      return <QuizFields block={block} {...shared} />;
    case "labLink":
      return <LabLinkFields block={block} {...shared} />;
    case "visual":
      return <VisualFields block={block} {...shared} />;
    case "video":
      return <VideoFields block={block} {...shared} />;
    case "image":
      return (
        <>
          <ImageField
            label={m.image}
            mediaId={block.mediaId}
            onChange={(mediaId) => onChange({ ...block, mediaId })}
            tools={tools}
            error={error("mediaId")}
          />
          <TextField
            label={m.alt}
            hint={m.altHint}
            value={block.alt}
            onChange={(alt) => onChange({ ...block, alt })}
            max={LIMITS.alt}
            required
            lang={lang}
            error={error("alt")}
          />
          <TextField
            label={m.caption}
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
              label={m.name}
              value={block.name}
              onChange={(name) => onChange({ ...block, name })}
              max={LIMITS.name}
              required
              lang={lang}
              error={error("name")}
              className="flex-[1_1_220px]"
            />
            <TextField
              label={m.role}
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
            label={m.bio}
            value={block.bio}
            onChange={(bio) => onChange({ ...block, bio })}
            max={LIMITS.bio}
            rows={3}
            lang={lang}
            error={error("bio")}
          />
          <ImageField
            label={m.photo}
            mediaId={block.photoMediaId}
            onChange={(photoMediaId) => onChange({ ...block, photoMediaId })}
            tools={tools}
            removable
          />
          {block.photoMediaId ? (
            <TextField
              label={m.photoAlt}
              hint={m.altHint}
              value={block.photoAlt}
              onChange={(photoAlt) => onChange({ ...block, photoAlt })}
              max={LIMITS.alt}
              required
              lang={lang}
              error={error("photoAlt")}
            />
          ) : null}
          <Repeater
            texts={messages.rows}
            label={m.links}
            items={block.links}
            onChange={(links) => onChange({ ...block, links })}
            itemLabel={(n) => fill(m.linkN, { n })}
            addLabel={m.addLink}
            empty={emptyLink}
            max={LIMITS.links}
          >
            {(link, change, i) => (
              <div className="flex flex-wrap gap-3.5">
                <TextField
                  label={m.linkLabel}
                  value={link.label}
                  onChange={(label) => change({ label })}
                  max={LIMITS.linkLabel}
                  required
                  lang={lang}
                  error={error(`links.${i}.label`)}
                  className="flex-[1_1_180px]"
                />
                <TextField
                  label={m.href}
                  hint={m.hrefHint}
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
            label={m.cardsTitle}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            lang={lang}
            error={error("title")}
          />
          <Repeater
            texts={messages.rows}
            label={m.cards}
            items={block.items}
            onChange={(items) => onChange({ ...block, items })}
            itemLabel={(n) => fill(m.cardN, { n })}
            addLabel={m.addCard}
            empty={emptyCard}
            max={LIMITS.cards}
          >
            {(item, change, i) => (
              <>
                <TextField
                  label={m.title}
                  value={item.title}
                  onChange={(title) => change({ title })}
                  max={LIMITS.cardTitle}
                  required
                  lang={lang}
                  error={error(`items.${i}.title`)}
                />
                <TextField
                  label={m.text}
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
            texts={messages.rows}
            label={m.stats}
            items={block.items}
            onChange={(items) => onChange({ ...block, items })}
            itemLabel={(n) => fill(m.statN, { n })}
            addLabel={m.addStat}
            empty={emptyStat}
            max={LIMITS.stats}
          >
            {(item, change, i) => (
              <div className="flex flex-wrap gap-3.5">
                <TextField
                  label={m.statValue}
                  value={item.value}
                  onChange={(value) => change({ value })}
                  max={LIMITS.statValue}
                  required
                  lang={lang}
                  error={error(`items.${i}.value`)}
                  className="flex-[1_1_140px]"
                />
                <TextField
                  label={m.statLabel}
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
            label={m.title}
            value={block.title}
            onChange={(title) => onChange({ ...block, title })}
            max={LIMITS.title}
            required
            lang={lang}
            error={error("title")}
          />
          <TextField
            label={m.text}
            value={block.text}
            onChange={(text) => onChange({ ...block, text })}
            max={LIMITS.ctaText}
            rows={2}
            lang={lang}
            error={error("text")}
          />
          <div className="flex flex-wrap gap-3.5">
            <TextField
              label={m.buttonLabel}
              value={block.buttonLabel}
              onChange={(buttonLabel) => onChange({ ...block, buttonLabel })}
              max={LIMITS.buttonLabel}
              required
              lang={lang}
              error={error("buttonLabel")}
              className="flex-[1_1_180px]"
            />
            <TextField
              label={m.href}
              hint={m.hrefHint}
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

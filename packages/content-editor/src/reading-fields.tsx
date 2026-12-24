"use client";

import { Button, Field, Input, Select, Textarea } from "@kubesec/ui";
import { useId, useState } from "react";
import {
  CALLOUT_VARIANTS,
  CODE_LANGUAGES,
  emptyLine,
  freeKey,
  issuesInTab,
  LIMITS,
  moveBlock,
  transcriptToLines,
  withColumn,
  withoutColumn,
  withoutRow,
  withRow,
  type EditorBlock,
  type EditorBlockOf,
} from "./blocks";
import { BlockListEditor } from "./block-list-editor";
import { fill } from "./messages";
import { ReferencePicker, VisualPicker } from "./reference-picker";
import { RichTextField } from "./rich-text-field";
import { control, ListError, TextField } from "./text-field";
import type { BlockTools } from "./tools";

type Props<T extends EditorBlock["type"]> = {
  block: EditorBlockOf<T>;
  onChange: (block: EditorBlock) => void;
  tools: BlockTools;
  /** The text of the problem of one of the block's fields, if it has one. */
  error: (field: string) => string | undefined;
};

/** Code: its language from the API's list, an optional file name, and the text as it is. */
export function CodeFields({ block, onChange, tools, error }: Props<"code">) {
  const m = tools.messages.fields;
  return (
    <>
      <div className="flex flex-wrap gap-3.5">
        <Field label={m.language} className="flex-[0_1_200px]">
          <Select
            size="md"
            value={block.language}
            onChange={(event) => {
              const language = CODE_LANGUAGES.find((known) => known === event.target.value);
              if (language) onChange({ ...block, language });
            }}
          >
            {CODE_LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </Select>
        </Field>
        <TextField
          label={m.filename}
          hint={m.filenameHint}
          value={block.filename}
          onChange={(filename) => onChange({ ...block, filename })}
          max={LIMITS.filename}
          mono
          error={error("filename")}
          className="flex-[1_1_240px]"
        />
      </div>
      <Field label={m.code} hint={m.codeHint} error={error("text")}>
        {/* Not wrapped and not trimmed: tabs, indentation and line ends are part of the code. */}
        <Textarea
          rows={10}
          wrap="off"
          required
          aria-required
          aria-invalid={error("text") ? true : undefined}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          maxLength={LIMITS.codeText}
          value={block.text}
          onChange={(event) => onChange({ ...block, text: event.target.value })}
          className="font-mono whitespace-pre [tab-size:4]"
        />
      </Field>
    </>
  );
}

/**
 * A terminal session: lines that are a command or its output. A pasted session is read at once:
 * its lines that start with the prompt become commands.
 */
export function TerminalFields({ block, onChange, tools, error }: Props<"terminal">) {
  const m = tools.messages.fields;
  const [transcript, setTranscript] = useState("");
  const id = useId();
  const lines = block.lines;
  const setLines = (changed: typeof lines) => onChange({ ...block, lines: changed });
  const room = LIMITS.terminalLines - lines.length;
  const blankOnly = lines.every((line) => line.text === "");
  return (
    <>
      <TextField
        label={m.prompt}
        hint={m.promptHint}
        value={block.prompt}
        onChange={(prompt) => onChange({ ...block, prompt })}
        max={LIMITS.prompt}
        mono
        error={error("prompt")}
        className="max-w-[260px]"
      />
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="text-14 text-body mb-2 p-0">{m.lines}</legend>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {lines.map((line, i) => {
            const name = fill(m.lineN, { n: i + 1 });
            const problem = error(`lines.${i}.text`) ?? error(`lines.${i}`);
            return (
              <li key={i} className="flex flex-col gap-1">
                <div role="group" aria-label={name} className="flex flex-wrap items-center gap-2">
                  <Select
                    size="md"
                    aria-label={`${name}: ${m.lineKind}`}
                    value={line.kind}
                    className="w-auto flex-[0_0_auto]"
                    onChange={(event) =>
                      setLines(
                        lines.map((old, at) =>
                          at === i
                            ? {
                                ...old,
                                kind: event.target.value === "output" ? "output" : "command",
                              }
                            : old,
                        ),
                      )
                    }
                  >
                    <option value="command">{m.command}</option>
                    <option value="output">{m.output}</option>
                  </Select>
                  <Input
                    size="md"
                    aria-label={`${name}: ${m.lineText}`}
                    aria-invalid={problem ? true : undefined}
                    className="min-w-0 flex-[1_1_220px] font-mono"
                    spellCheck={false}
                    autoCapitalize="none"
                    maxLength={LIMITS.terminalText}
                    value={line.text}
                    onChange={(event) =>
                      setLines(
                        lines.map((old, at) =>
                          at === i ? { ...old, text: event.target.value } : old,
                        ),
                      )
                    }
                    // A session pasted into a line becomes lines from there on.
                    onPaste={(event) => {
                      const pasted = event.clipboardData.getData("text");
                      if (!/[\r\n]/.test(pasted)) return;
                      event.preventDefault();
                      const read = transcriptToLines(pasted, block.prompt);
                      setLines(
                        [...lines.slice(0, i), ...read, ...lines.slice(i + 1)].slice(
                          0,
                          LIMITS.terminalLines,
                        ),
                      );
                    }}
                  />
                  <button
                    type="button"
                    aria-label={fill(tools.messages.blocks.moveUp, { name })}
                    aria-disabled={i === 0 || undefined}
                    onClick={() => setLines(moveBlock(lines, i, -1))}
                    className={control}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    aria-label={fill(tools.messages.blocks.moveDown, { name })}
                    aria-disabled={i === lines.length - 1 || undefined}
                    onClick={() => setLines(moveBlock(lines, i, 1))}
                    className={control}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    aria-label={fill(m.removeLine, { name })}
                    onClick={() => setLines(lines.filter((_, at) => at !== i))}
                    className={control}
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
                <ListError text={problem} />
              </li>
            );
          })}
        </ol>
        <ListError text={error("lines")} />
        {room > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="md"
            className="self-start"
            onClick={() => setLines([...lines, { ...emptyLine }])}
          >
            {m.addLine}
          </Button>
        ) : null}
      </fieldset>
      <Field label={m.transcript} hint={m.transcriptHint}>
        <Textarea
          id={id}
          rows={4}
          wrap="off"
          spellCheck={false}
          autoCapitalize="none"
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          className="font-mono whitespace-pre"
        />
      </Field>
      <Button
        type="button"
        variant="outline"
        size="md"
        className="self-start"
        disabled={transcript.trim() === ""}
        onClick={() => {
          const read = transcriptToLines(transcript, block.prompt);
          // Lines nobody wrote in yet make way; written ones are kept and the session follows.
          setLines((blankOnly ? read : [...lines, ...read]).slice(0, LIMITS.terminalLines));
          setTranscript("");
        }}
      >
        {m.useTranscript}
      </Button>
    </>
  );
}

export function CalloutFields({ block, onChange, tools, error }: Props<"callout">) {
  const m = tools.messages.fields;
  return (
    <>
      <div className="flex flex-wrap gap-3.5">
        <Field label={m.variant} className="flex-[0_1_220px]">
          <Select
            size="md"
            value={block.variant}
            onChange={(event) => {
              const variant = CALLOUT_VARIANTS.find((known) => known === event.target.value);
              if (variant) onChange({ ...block, variant });
            }}
          >
            {CALLOUT_VARIANTS.map((variant) => (
              <option key={variant} value={variant}>
                {m.variants[variant]}
              </option>
            ))}
          </Select>
        </Field>
        <TextField
          label={m.calloutTitle}
          value={block.title}
          onChange={(title) => onChange({ ...block, title })}
          max={LIMITS.calloutTitle}
          lang={tools.lang}
          error={error("title")}
          className="flex-[1_1_260px]"
        />
      </div>
      <RichTextField
        value={block.source}
        onChange={(source) => onChange({ ...block, source })}
        lang={tools.lang}
        texts={tools.messages.richText}
        error={error("source")}
        rows={4}
      />
    </>
  );
}

/**
 * A table: a header row and rows of cells, each a line of text with the inline signs. Rows and
 * columns are added at the end and removed by their own buttons; the grid scrolls inside its box
 * on a narrow screen.
 */
export function TableFields({ block, onChange, tools, error }: Props<"table">) {
  const m = tools.messages.fields;
  const columns = block.header.length;
  const cellClass = "min-w-[140px] font-normal";
  const setCell = (row: number | null, column: number, value: string) =>
    onChange(
      row === null
        ? { ...block, header: block.header.map((old, c) => (c === column ? value : old)) }
        : {
            ...block,
            rows: block.rows.map((cells, r) =>
              r === row ? cells.map((old, c) => (c === column ? value : old)) : cells,
            ),
          },
    );
  const problems = [
    ...block.header.map((_, c) => error(`header.${c}`)),
    ...block.rows.flatMap((row, r) => row.map((_, c) => error(`rows.${r}.${c}`))),
    error("header"),
    error("rows"),
  ].filter((text) => text !== undefined);
  return (
    <>
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="text-14 text-body mb-2 p-0">{m.table}</legend>
        {/* A grid of fields, not a data table: every field has its own name. */}
        <div className="overflow-x-auto pb-1">
          <div
            className="grid w-max gap-2"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(140px, 1fr)) auto` }}
          >
            {block.header.map((cell, c) => (
              <Input
                key={`h${c}`}
                size="md"
                lang={tools.lang}
                aria-label={fill(m.headerCell, { column: c + 1 })}
                aria-invalid={error(`header.${c}`) ? true : undefined}
                className={`${cellClass} font-semibold`}
                value={cell}
                onChange={(event) => setCell(null, c, event.target.value)}
              />
            ))}
            <span />
            {block.rows.map((row, r) => [
              ...row.map((cell, c) => (
                <Input
                  key={`r${r}c${c}`}
                  size="md"
                  lang={tools.lang}
                  aria-label={fill(m.cell, { row: r + 1, column: c + 1 })}
                  aria-invalid={error(`rows.${r}.${c}`) ? true : undefined}
                  className={cellClass}
                  value={cell}
                  onChange={(event) => setCell(r, c, event.target.value)}
                />
              )),
              <button
                key={`r${r}x`}
                type="button"
                aria-label={fill(m.removeRow, { n: r + 1 })}
                aria-disabled={block.rows.length <= 1 || undefined}
                onClick={() => {
                  if (block.rows.length > 1) onChange(withoutRow(block, r));
                }}
                className={`${control} self-center`}
              >
                <span aria-hidden="true">✕</span>
              </button>,
            ])}
            {block.header.map((_, c) => (
              <button
                key={`x${c}`}
                type="button"
                aria-label={fill(m.removeColumn, { n: c + 1 })}
                aria-disabled={columns <= 1 || undefined}
                onClick={() => {
                  if (columns > 1) onChange(withoutColumn(block, c));
                }}
                className={`${control} justify-self-start`}
              >
                <span aria-hidden="true">✕</span>
              </button>
            ))}
            <span />
          </div>
        </div>
        <span className="text-13 text-subtle">{m.tableHint}</span>
        <ListError text={problems[0]} />
        <div className="flex flex-wrap gap-2">
          {block.rows.length < LIMITS.rows ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => onChange(withRow(block))}
            >
              {m.addRow}
            </Button>
          ) : null}
          {columns < LIMITS.columns ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => onChange(withColumn(block))}
            >
              {m.addColumn}
            </Button>
          ) : null}
        </div>
      </fieldset>
      <TextField
        label={m.tableCaption}
        value={block.caption}
        onChange={(caption) => onChange({ ...block, caption })}
        max={LIMITS.caption}
        lang={tools.lang}
        error={error("caption")}
      />
    </>
  );
}

/**
 * Tabs: two to eight, each with a label and its own list of blocks (every reading block except
 * tabs). What the server refuses inside a tab is shown at that block of that tab.
 */
export function TabsFields({
  block,
  index,
  onChange,
  tools,
  error,
}: Props<"tabs"> & { index: number }) {
  const m = tools.messages.fields;
  const tabs = block.tabs;
  const setTabs = (changed: typeof tabs) => onChange({ ...block, tabs: changed });
  const inner = tools.types.filter((type) => type !== "tabs");
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="text-14 text-body mb-2 p-0">{m.tabs}</legend>
      {tabs.map((tab, t) => {
        const name = fill(m.tabN, { n: t + 1 });
        return (
          <div
            key={tab.key}
            role="group"
            aria-label={name}
            className="border-line bg-base flex flex-col gap-3 rounded-lg border p-3.5"
          >
            <div className="flex flex-wrap items-end gap-2">
              <TextField
                label={`${name}: ${m.tabLabel}`}
                value={tab.label}
                onChange={(label) =>
                  setTabs(tabs.map((old, at) => (at === t ? { ...old, label } : old)))
                }
                max={LIMITS.tabLabel}
                required
                lang={tools.lang}
                error={error(`tabs.${t}.label`)}
                className="flex-[1_1_220px]"
              />
              <span className="flex gap-1.5 pb-1">
                <button
                  type="button"
                  aria-label={fill(tools.messages.blocks.moveUp, { name })}
                  aria-disabled={t === 0 || undefined}
                  onClick={() => setTabs(moveBlock(tabs, t, -1))}
                  className={control}
                >
                  <span aria-hidden="true">↑</span>
                </button>
                <button
                  type="button"
                  aria-label={fill(tools.messages.blocks.moveDown, { name })}
                  aria-disabled={t === tabs.length - 1 || undefined}
                  onClick={() => setTabs(moveBlock(tabs, t, 1))}
                  className={control}
                >
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  aria-label={fill(m.removeTab, { name })}
                  aria-disabled={tabs.length <= LIMITS.minTabs || undefined}
                  onClick={() => {
                    if (tabs.length > LIMITS.minTabs) setTabs(tabs.filter((_, at) => at !== t));
                  }}
                  className={control}
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </span>
            </div>
            <BlockListEditor
              title={fill(m.tabBlocks, { name })}
              emptyText={m.tabEmpty}
              keyPrefix={`${tab.key}-`}
              blocks={tab.blocks}
              onChange={(blocks) =>
                setTabs(tabs.map((old, at) => (at === t ? { ...old, blocks } : old)))
              }
              tools={{ ...tools, types: inner, issues: issuesInTab(tools.issues, index, t) }}
            />
          </div>
        );
      })}
      <ListError text={error("tabs")} />
      {tabs.length < LIMITS.tabs ? (
        <Button
          type="button"
          variant="outline"
          size="md"
          className="self-start"
          onClick={() =>
            setTabs([...tabs, { key: freeKey(tabs, `${block.key}t`), label: "", blocks: [] }])
          }
        >
          {m.addTab}
        </Button>
      ) : null}
    </fieldset>
  );
}

/** The blocks that point at something else: a quiz, a lab, a visual lesson, a video. */
export function QuizFields({ block, onChange, tools, error }: Props<"quiz">) {
  return (
    <ReferencePicker
      label={tools.messages.fields.quiz}
      value={block.lessonId}
      onChange={(lessonId) => onChange({ ...block, lessonId })}
      options={tools.quizzes ?? []}
      texts={tools.messages.picker}
      error={error("lessonId")}
    />
  );
}

export function LabLinkFields({ block, onChange, tools, error }: Props<"labLink">) {
  const m = tools.messages.fields;
  return (
    <>
      <ReferencePicker
        label={m.lab}
        value={block.templateId}
        onChange={(templateId) => onChange({ ...block, templateId })}
        options={tools.labs ?? []}
        texts={tools.messages.picker}
        error={error("templateId")}
      />
      <TextField
        label={m.labLabel}
        hint={m.labLabelHint}
        value={block.label}
        onChange={(label) => onChange({ ...block, label })}
        max={LIMITS.labLabel}
        lang={tools.lang}
        error={error("label")}
      />
    </>
  );
}

export function VisualFields({ block, onChange, tools, error }: Props<"visual">) {
  const m = tools.messages.fields;
  return (
    <VisualPicker
      label={m.visual}
      hint={m.visualHint}
      value={block.visualId}
      onChange={(visualId) => onChange({ ...block, visualId })}
      options={tools.visuals}
      texts={tools.messages.picker}
      error={error("visualId")}
    />
  );
}

export function VideoFields({ block, onChange, tools, error }: Props<"video">) {
  const m = tools.messages.fields;
  return (
    <>
      <Field label={m.videoSource} className="max-w-[320px]">
        <Select
          size="md"
          value={block.source}
          onChange={(event) =>
            onChange({ ...block, source: event.target.value === "url" ? "url" : "lecture" })
          }
        >
          <option value="lecture">{m.videoLecture}</option>
          <option value="url">{m.videoUrl}</option>
        </Select>
      </Field>
      {block.source === "lecture" ? (
        <ReferencePicker
          label={m.lecture}
          value={block.lectureId}
          onChange={(lectureId) => onChange({ ...block, lectureId })}
          options={tools.lectures ?? []}
          texts={tools.messages.picker}
          error={error("lectureId")}
        />
      ) : (
        <TextField
          label={m.url}
          hint={m.urlHint}
          value={block.url}
          onChange={(url) => onChange({ ...block, url })}
          max={LIMITS.href}
          required
          type="url"
          error={error("url") ?? error("embedUrl")}
        />
      )}
    </>
  );
}

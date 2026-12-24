"use client";

import { Button, cn, Field, Select } from "@kubesec/ui";
import { useEffect, useId, useRef, useState } from "react";
import {
  emptyBlock,
  freeKey,
  isBlank,
  moveBlock,
  problemOf,
  removeBlock,
  replaceBlock,
  type BlockType,
  type EditorBlock,
} from "./blocks";
import { BlockFields } from "./block-fields";
import { Confirm } from "./confirm";
import { fill } from "./messages";
import { control } from "./text-field";
import type { BlockTools } from "./tools";

type Focus = { key: string; control: "up" | "down" | "fields" };

/**
 * The blocks of a text, one after the other: each with its type's fields and three buttons (up,
 * down, delete), and "add" at the end. The buttons are real buttons, so the order can be changed
 * with the keyboard alone; after a move the focus stays on the pressed button of the moved block,
 * and a live region says where the block is now. The parent keeps the list.
 *
 * The same list edits the blocks of one tab (`title`, `emptyText`, `keyPrefix`): its section is
 * then named by `title`, and its new blocks get keys no other list of the page has.
 */
export function BlockListEditor({
  blocks,
  onChange,
  tools,
  title,
  emptyText,
  keyPrefix = "",
}: {
  blocks: EditorBlock[];
  onChange: (blocks: EditorBlock[]) => void;
  tools: BlockTools;
  /** The name of the list; the page's own list is "Blocks". */
  title?: string;
  emptyText?: string;
  keyPrefix?: string;
}) {
  const t = tools.messages.blocks;
  const tt = tools.messages.types;
  const { types } = tools;
  const nested = title !== undefined;
  const titleId = useId();
  const [adding, setAdding] = useState<BlockType>(
    types.includes("richText") ? "richText" : types[0]!,
  );
  const [removing, setRemoving] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const focus = useRef<Focus | null>(null);

  // After the list was drawn again: back to the button that moved, or into the new block.
  useEffect(() => {
    const wanted = focus.current;
    if (!wanted) return;
    focus.current = null;
    const item = list.current?.querySelector(`[data-block="${wanted.key}"]`);
    const target =
      wanted.control === "fields"
        ? item?.querySelector<HTMLElement>("input:not([type=file]), textarea, select")
        : item?.querySelector<HTMLElement>(`[data-control="${wanted.control}"]`);
    target?.focus();
  });

  const name = (block: EditorBlock, index: number) =>
    fill(t.label, { n: index + 1, type: tt[block.type] });

  const move = (index: number, step: -1 | 1) => {
    const block = blocks[index];
    const moved = moveBlock(blocks, index, step);
    if (!block || moved === blocks) return;
    focus.current = { key: block.key, control: step === -1 ? "up" : "down" };
    setSaid(
      fill(t.moved, { type: tt[block.type], position: index + step + 1, total: blocks.length }),
    );
    onChange(moved);
  };

  const remove = (index: number) => {
    const block = blocks[index];
    if (!block) return;
    setSaid(fill(t.removed, { name: name(block, index) }));
    onChange(removeBlock(blocks, index));
  };

  const add = () => {
    const block = emptyBlock(adding, freeKey(blocks, keyPrefix));
    focus.current = { key: block.key, control: "fields" };
    setSaid(fill(t.added, { name: name(block, blocks.length) }));
    onChange([...blocks, block]);
  };

  const removingIndex = blocks.findIndex((block) => block.key === removing);
  const removingBlock = blocks[removingIndex];
  const listProblem = problemOf(tools.issues, null, "blocks");
  const Title = nested ? "h3" : "h2";

  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-3.5">
      <Title
        id={titleId}
        className={
          nested
            ? "text-14 text-body m-0 font-normal"
            : "font-heading text-20 text-fg m-0 font-semibold"
        }
      >
        {title ?? t.title}
      </Title>
      {blocks.length === 0 ? (
        <p className="text-14 text-muted m-0">{emptyText ?? t.empty}</p>
      ) : null}
      <ol ref={list} className="m-0 flex list-none flex-col gap-3.5 p-0">
        {blocks.map((block, index) => {
          const label = name(block, index);
          const first = index === 0;
          const last = index === blocks.length - 1;
          // The server refused the block as a whole (`/blocks/3`), or a value no field shows.
          const refused = problemOf(tools.issues, index, "type");
          return (
            <li key={block.key} data-block={block.key}>
              <div
                role="group"
                aria-label={label}
                className={cn(
                  "bg-surface flex min-w-0 flex-col gap-3.5 rounded-lg border p-4",
                  tools.issues.some((issue) => issue.block === index)
                    ? "border-line-danger"
                    : "border-line-strong",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-15 text-fg font-semibold">{label}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {/* aria-disabled, not disabled: the button keeps the focus at either end. */}
                    <button
                      type="button"
                      data-control="up"
                      aria-label={fill(t.moveUp, { name: label })}
                      aria-disabled={first || undefined}
                      onClick={() => move(index, -1)}
                      className={control}
                    >
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button
                      type="button"
                      data-control="down"
                      aria-label={fill(t.moveDown, { name: label })}
                      aria-disabled={last || undefined}
                      onClick={() => move(index, 1)}
                      className={control}
                    >
                      <span aria-hidden="true">↓</span>
                    </button>
                    <button
                      type="button"
                      aria-label={fill(t.remove, { name: label })}
                      // An empty block goes at once; a written one asks first.
                      onClick={() => (isBlank(block) ? remove(index) : setRemoving(block.key))}
                      className={cn(control, "hover:border-line-danger hover:text-danger")}
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </span>
                </div>
                {refused ? (
                  <span role="alert" className="text-13 text-danger">
                    {t.refused}
                  </span>
                ) : null}
                <BlockFields
                  block={block}
                  index={index}
                  onChange={(changed) => onChange(replaceBlock(blocks, index, changed))}
                  tools={tools}
                />
              </div>
            </li>
          );
        })}
      </ol>
      {listProblem ? (
        <span role="alert" className="text-13 text-danger">
          {tools.messages.problems[listProblem]}
        </span>
      ) : null}
      {blocks.length < tools.maxBlocks ? (
        <div className="flex flex-wrap items-end gap-2.5">
          <Field label={t.addType} className="flex-[0_1_260px]">
            <Select
              size="md"
              value={adding}
              onChange={(event) => {
                const type = types.find((known) => known === event.target.value);
                if (type) setAdding(type);
              }}
            >
              {types.map((type) => (
                <option key={type} value={type}>
                  {tt[type]}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="button" variant="outline" size="lg" className="px-[22px]" onClick={add}>
            {t.add}
          </Button>
        </div>
      ) : (
        <p className="text-14 text-muted m-0">{fill(t.full, { max: tools.maxBlocks })}</p>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
      <Confirm
        open={removingBlock !== undefined}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          remove(removingIndex);
          setRemoving(null);
        }}
        title={t.removeConfirm.title}
        text={
          removingBlock
            ? fill(t.removeConfirm.text, { name: name(removingBlock, removingIndex) })
            : ""
        }
        action={t.removeConfirm.action}
        cancel={t.removeConfirm.cancel}
      />
    </section>
  );
}

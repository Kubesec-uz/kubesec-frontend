"use client";

import {
  PAGE_BLOCK_TYPES,
  type EditablePageBlockType as PageBlockType,
} from "@kubesec/ui/page-blocks";
import { Button, cn, Field, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/forms/ask-dialog";
import { outlineButton } from "@/lib/buttons";
import {
  emptyBlock,
  freeKey,
  isBlank,
  LIMITS,
  moveBlock,
  problemOf,
  removeBlock,
  replaceBlock,
  type EditorBlock,
} from "@/lib/page-blocks";
import { BlockFields } from "./block-fields";
import type { BlockTools } from "./tools";

const control =
  "touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px] aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

type Focus = { key: string; control: "up" | "down" | "fields" };

/**
 * The blocks of a page, one after the other: each with its type's fields and three buttons (up,
 * down, delete), and "add" at the end. The buttons are real buttons, so the order can be changed
 * with the keyboard alone; after a move the focus stays on the pressed button of the moved block,
 * and a live region says where the block is now. The parent keeps the list.
 */
export function BlockListEditor({
  blocks,
  onChange,
  tools,
}: {
  blocks: EditorBlock[];
  onChange: (blocks: EditorBlock[]) => void;
  tools: BlockTools;
}) {
  const t = useTranslations("pages.blocks");
  const tt = useTranslations("pages.types");
  const tp = useTranslations("pages.problems");
  const [adding, setAdding] = useState<PageBlockType>("richText");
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
    t("label", { n: index + 1, type: tt(block.type) });

  const move = (index: number, step: -1 | 1) => {
    const block = blocks[index];
    const moved = moveBlock(blocks, index, step);
    if (!block || moved === blocks) return;
    focus.current = { key: block.key, control: step === -1 ? "up" : "down" };
    setSaid(t("moved", { type: tt(block.type), position: index + step + 1, total: blocks.length }));
    onChange(moved);
  };

  const remove = (index: number) => {
    const block = blocks[index];
    if (!block) return;
    setSaid(t("removed", { name: name(block, index) }));
    onChange(removeBlock(blocks, index));
  };

  const add = () => {
    const block = emptyBlock(adding, freeKey(blocks));
    focus.current = { key: block.key, control: "fields" };
    setSaid(t("added", { name: name(block, blocks.length) }));
    onChange([...blocks, block]);
  };

  const removingIndex = blocks.findIndex((block) => block.key === removing);
  const removingBlock = blocks[removingIndex];
  const listProblem = problemOf(tools.issues, null, "blocks");

  return (
    <section aria-labelledby="page-blocks-title" className="flex flex-col gap-3.5">
      <h2 id="page-blocks-title" className="font-heading text-20 text-fg m-0 font-semibold">
        {t("title")}
      </h2>
      {blocks.length === 0 ? <p className="text-14 text-muted m-0">{t("empty")}</p> : null}
      <ol ref={list} className="m-0 flex list-none flex-col gap-3.5 p-0">
        {blocks.map((block, index) => {
          const label = name(block, index);
          const first = index === 0;
          const last = index === blocks.length - 1;
          return (
            <li key={block.key} data-block={block.key}>
              <div
                role="group"
                aria-label={label}
                className="border-line-strong bg-surface flex flex-col gap-3.5 rounded-lg border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-15 text-fg font-semibold">{label}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {/* aria-disabled, not disabled: the button keeps the focus at either end. */}
                    <button
                      type="button"
                      data-control="up"
                      aria-label={t("moveUp", { name: label })}
                      aria-disabled={first || undefined}
                      onClick={() => move(index, -1)}
                      className={control}
                    >
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button
                      type="button"
                      data-control="down"
                      aria-label={t("moveDown", { name: label })}
                      aria-disabled={last || undefined}
                      onClick={() => move(index, 1)}
                      className={control}
                    >
                      <span aria-hidden="true">↓</span>
                    </button>
                    <button
                      type="button"
                      aria-label={t("remove", { name: label })}
                      // An empty block goes at once; a written one asks first.
                      onClick={() => (isBlank(block) ? remove(index) : setRemoving(block.key))}
                      className={cn(control, "hover:border-line-danger hover:text-danger")}
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </span>
                </div>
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
          {tp(listProblem)}
        </span>
      ) : null}
      {blocks.length < LIMITS.blocks ? (
        <div className="flex flex-wrap items-end gap-2.5">
          <Field label={t("addType")} className="flex-[0_1_260px]">
            <Select
              size="md"
              value={adding}
              onChange={(event) => {
                const type = PAGE_BLOCK_TYPES.find((known) => known === event.target.value);
                if (type) setAdding(type);
              }}
            >
              {PAGE_BLOCK_TYPES.map((type) => (
                <option key={type} value={type}>
                  {tt(type)}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="button" {...outlineButton} onClick={add}>
            {t("add")}
          </Button>
        </div>
      ) : (
        <p className="text-14 text-muted m-0">{t("full", { max: LIMITS.blocks })}</p>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
      <ConfirmDialog
        open={removingBlock !== undefined}
        onOpenChange={(open) => (open ? undefined : setRemoving(null))}
        title={t("removeConfirm.title")}
        text={
          removingBlock ? t("removeConfirm.text", { name: name(removingBlock, removingIndex) }) : ""
        }
        action={t("removeConfirm.action")}
        run={async () => {
          remove(removingIndex);
          setRemoving(null);
          return { ok: true, data: null };
        }}
      />
    </section>
  );
}

"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@kubesec/ui";
import type { ReactNode } from "react";
import { moveBlock } from "./blocks";
import { fill, type EditorMessages } from "./messages";

type Texts = EditorMessages["rows"];

/**
 * The handle "⋮⋮" before an item of a list: a menu (move, delete), so everything works with the
 * keyboard; Alt+↑ and Alt+↓ move the item straight away. The admin forms have the same handle.
 */
function RowMenu({
  label,
  texts,
  onMove,
  isFirst,
  isLast,
  onDelete,
}: {
  label: string;
  texts: Texts;
  onMove: (step: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        look="bare"
        indicator={false}
        aria-label={fill(texts.actionsFor, { name: label })}
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
        onKeyDown={(event) => {
          if (!event.altKey) return;
          const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
          if (step === 0 || (step === -1 && isFirst) || (step === 1 && isLast)) return;
          // Before the menu's own arrow keys.
          event.preventDefault();
          onMove(step);
        }}
      >
        ⋮⋮
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem disabled={isFirst} onSelect={() => onMove(-1)}>
          {texts.moveUp}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLast} onSelect={() => onMove(1)}>
          {texts.moveDown}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDelete}>{texts.delete}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A list of small groups of fields, such as the cards of a block. The parent keeps the values. */
export function Repeater<T>({
  label,
  texts,
  items,
  onChange,
  itemLabel,
  addLabel,
  empty,
  max,
  children,
}: {
  label: string;
  texts: Texts;
  items: T[];
  onChange: (items: T[]) => void;
  itemLabel: (n: number) => string;
  addLabel: string;
  /** A new item. */
  empty: T;
  max: number;
  children: (item: T, change: (changed: Partial<T>) => void, index: number) => ReactNode;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="text-14 text-body mb-2 p-0">{label}</legend>
      {items.length === 0 ? <p className="text-14 text-muted m-0">{texts.none}</p> : null}
      {items.map((item, index) => (
        <div
          key={index}
          role="group"
          aria-label={itemLabel(index + 1)}
          className="border-line bg-base flex flex-col gap-3 rounded-lg border p-3.5"
        >
          <div className="text-14 text-fg flex items-center gap-2 font-semibold">
            <RowMenu
              label={itemLabel(index + 1)}
              texts={texts}
              isFirst={index === 0}
              isLast={index === items.length - 1}
              onMove={(step) => onChange(moveBlock(items, index, step))}
              onDelete={() => onChange(items.filter((_, i) => i !== index))}
            />
            {itemLabel(index + 1)}
          </div>
          {children(
            item,
            (changed) =>
              onChange(items.map((old, i) => (i === index ? { ...old, ...changed } : old))),
            index,
          )}
        </div>
      ))}
      {items.length < max ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="self-start px-[22px]"
          onClick={() => onChange([...items, empty])}
        >
          {addLabel}
        </Button>
      ) : null}
    </fieldset>
  );
}

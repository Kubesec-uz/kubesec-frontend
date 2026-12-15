"use client";

import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { RowMenu } from "@/components/forms/row-menu";
import { outlineButton } from "@/lib/buttons";
import { swap } from "@/lib/outline";

/** A list of small groups of fields, such as the steps of a lab. The parent keeps the values. */
export function Repeater<T>({
  label,
  items,
  onChange,
  itemLabel,
  addLabel,
  empty,
  max,
  children,
}: {
  label: string;
  items: T[];
  onChange: (items: T[]) => void;
  itemLabel: (n: number) => string;
  addLabel: string;
  /** A new item. */
  empty: T;
  max: number;
  children: (item: T, change: (changed: Partial<T>) => void, index: number) => ReactNode;
}) {
  const t = useTranslations("form");
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="text-14 text-body mb-2 p-0">{label}</legend>
      {items.length === 0 ? <p className="text-14 text-muted m-0">{t("none")}</p> : null}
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
              isFirst={index === 0}
              isLast={index === items.length - 1}
              onMove={(step) => onChange(swap(items, index, step))}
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
          {...outlineButton}
          className="self-start px-[22px]"
          onClick={() => onChange([...items, empty])}
        >
          {addLabel}
        </Button>
      ) : null}
    </fieldset>
  );
}

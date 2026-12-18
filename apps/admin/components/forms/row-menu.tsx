"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, type PointerEvent } from "react";
import type { Step } from "@/lib/outline";

/**
 * The design's handle "⋮⋮" before modules, lessons and questions. It opens a menu (move,
 * rename, delete), so everything also works with the keyboard; Alt+↑ and Alt+↓ move the row
 * straight away. With `onDrag`, the handle also drags the row: a press that moves drags, a
 * press that does not opens the menu.
 */
export function RowMenu({
  label,
  onMove,
  isFirst,
  isLast,
  onRename,
  onDelete,
  onDrag,
  disabled,
}: {
  label: string;
  onMove?: (step: Step) => void;
  isFirst?: boolean;
  isLast?: boolean;
  onRename?: () => void;
  /** Absent while deleting is not allowed. */
  onDelete?: () => void;
  /** Starts a drag (startDragReorder); the second argument opens the menu after a plain press. */
  onDrag?: (event: PointerEvent<HTMLElement>, openMenu: () => void) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("form");
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        look="bare"
        indicator={false}
        disabled={disabled}
        aria-label={t("actionsFor", { name: label })}
        aria-keyshortcuts={onMove ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
        className={onDrag ? "cursor-grab touch-none" : undefined}
        onPointerDown={onDrag ? (event) => onDrag(event, () => setOpen(true)) : undefined}
        onKeyDown={(event) => {
          if (!onMove || !event.altKey) return;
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
        {onMove ? (
          <>
            <DropdownMenuItem disabled={isFirst} onSelect={() => onMove(-1)}>
              {t("moveUp")}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isLast} onSelect={() => onMove(1)}>
              {t("moveDown")}
            </DropdownMenuItem>
          </>
        ) : null}
        {onRename ? <DropdownMenuItem onSelect={onRename}>{t("rename")}</DropdownMenuItem> : null}
        {onDelete ? <DropdownMenuItem onSelect={onDelete}>{t("delete")}</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

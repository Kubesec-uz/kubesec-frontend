"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import type { Step } from "@/lib/outline";

/**
 * The design's handle "⋮⋮" before modules, lessons and questions. It opens a menu and is not for
 * dragging: that way the order can also be changed with the keyboard and on a phone.
 */
export function RowMenu({
  label,
  onMove,
  isFirst,
  isLast,
  onRename,
  onDelete,
  disabled,
}: {
  label: string;
  onMove?: (step: Step) => void;
  isFirst?: boolean;
  isLast?: boolean;
  onRename?: () => void;
  /** Absent while deleting is not allowed. */
  onDelete?: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations("form");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        look="bare"
        indicator={false}
        disabled={disabled}
        aria-label={t("actionsFor", { name: label })}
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

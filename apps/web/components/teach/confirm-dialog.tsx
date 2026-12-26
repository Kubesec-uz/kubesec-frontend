"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kubesec/ui";
import { useTransition } from "react";

/** Asks before an action that loses something; "cancel" is the first button. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  action,
  cancel,
  danger = false,
  run,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  action: string;
  cancel: string;
  danger?: boolean;
  run: () => Promise<void> | void;
}) {
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
        <div className="flex flex-wrap justify-end gap-2.5">
          <DialogClose asChild>
            <Button type="button" variant="outline" size="md">
              {cancel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant={danger ? "danger-solid" : "gradient"}
            size="md"
            loading={pending}
            onClick={() =>
              start(async () => {
                await run();
                onOpenChange(false);
              })
            }
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

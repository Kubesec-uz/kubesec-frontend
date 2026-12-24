"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@kubesec/ui";

/** Asks before something written is deleted. A click beside it does not answer; Esc cancels. */
export function Confirm({
  open,
  onClose,
  onConfirm,
  title,
  text,
  action,
  cancel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  text: string;
  action: string;
  cancel: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent dismissible={false}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="md">
              {cancel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="danger-solid"
            size="md"
            shape="rounded"
            onClick={onConfirm}
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

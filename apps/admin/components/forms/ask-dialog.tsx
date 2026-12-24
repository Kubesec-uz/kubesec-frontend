"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Textarea,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type ReactNode } from "react";
import { FormError } from "@/components/form-error";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  title: string;
  text: string;
  action: string;
};

/** Asks for the reason that the audit log keeps, then runs the action. */
export function ReasonDialog({
  run,
  ...dialog
}: DialogProps & { run: (reason: string) => Promise<ActionResult> }) {
  const t = useTranslations("form");
  return (
    <AskDialog {...dialog} run={run} variant="danger-solid">
      <Field label={t("reason")}>
        <Textarea name="answer" rows={3} required maxLength={500} />
      </Field>
    </AskDialog>
  );
}

/** Asks for a note to someone, such as why a text goes back to its author. Not a danger. */
export function NoteDialog({
  label,
  run,
  ...dialog
}: DialogProps & { label: string; run: (note: string) => Promise<ActionResult> }) {
  return (
    <AskDialog {...dialog} run={run}>
      <Field label={label}>
        <Textarea name="answer" rows={4} required maxLength={2000} />
      </Field>
    </AskDialog>
  );
}

/** Asks whether something may be deleted. */
export function ConfirmDialog({
  run,
  ...dialog
}: DialogProps & { run: () => Promise<ActionResult> }) {
  return <AskDialog {...dialog} run={run} variant="danger-solid" />;
}

/** Asks for a title, e.g. of a module. */
export function TitleDialog({
  label,
  defaultValue,
  run,
  ...dialog
}: DialogProps & {
  label: string;
  defaultValue?: string;
  run: (title: string) => Promise<ActionResult>;
}) {
  return (
    <AskDialog {...dialog} run={run}>
      <Field label={label}>
        <Input size="md" name="answer" required maxLength={200} defaultValue={defaultValue} />
      </Field>
    </AskDialog>
  );
}

function AskDialog({
  open,
  onOpenChange,
  trigger,
  title,
  text,
  action,
  run,
  variant,
  children,
}: DialogProps & {
  run: (answer: string) => Promise<ActionResult>;
  variant?: "danger-solid";
  children?: ReactNode;
}) {
  const t = useTranslations("form");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setResult(null);
        onOpenChange(next);
      }}
    >
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      {/* A dangerous question stays open on a click beside it (v2.2); Esc still cancels. */}
      <DialogContent dismissible={variant !== "danger-solid"}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
        <form
          id={form}
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const answer = String(new FormData(event.currentTarget).get("answer") ?? "");
            startTransition(async () => {
              const outcome = await run(answer);
              startTransition(() => {
                setResult(outcome);
                if (outcome.ok) onOpenChange(false);
              });
            });
          }}
        >
          {children}
          <FormError result={result} />
        </form>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="md">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form={form}
            variant={variant}
            size="md"
            shape="rounded"
            loading={pending}
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

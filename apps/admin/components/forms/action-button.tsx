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
  type ButtonProps,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";

/**
 * A button that runs a Server Action. With `confirm` it asks first. The result is shown next to
 * the button: changes that keep the page as it is (a mail was sent) need a sign that they worked.
 */
export function ActionButton({
  run,
  confirm,
  doneLabel,
  children,
  ...button
}: Omit<ButtonProps, "onClick" | "type"> & {
  run: () => Promise<ActionResult>;
  confirm?: { title: string; text: string; action: string };
  doneLabel?: string;
}) {
  const t = useTranslations("form");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const start = () =>
    startTransition(async () => {
      const answer = await run();
      startTransition(() => {
        setResult(answer);
        setOpen(false);
      });
    });

  return (
    <div className="flex flex-col items-start gap-1.5">
      {confirm ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button type="button" disabled={pending} {...button}>
              {children}
            </Button>
          </DialogTrigger>
          <DialogContent dismissible={false}>
            <DialogTitle>{confirm.title}</DialogTitle>
            <DialogDescription>{confirm.text}</DialogDescription>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="md">
                  {t("cancel")}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="danger-solid"
                size="md"
                shape="rounded"
                loading={pending}
                onClick={start}
              >
                {confirm.action}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        <Button type="button" loading={pending} onClick={start} {...button}>
          {children}
        </Button>
      )}
      <span role="status" className="text-14 text-green-light empty:hidden">
        {result?.ok && !pending ? doneLabel : null}
      </span>
      <FormError result={result} />
    </div>
  );
}

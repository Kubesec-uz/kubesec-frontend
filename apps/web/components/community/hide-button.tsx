"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  toast,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { hideComment, hideThread } from "@/lib/actions/community";
import { communityHref } from "@/lib/routes";

type Props =
  | { kind: "thread"; id: string }
  /** `path` is the page that shows the comment; `author` names it for screen readers. */
  | { kind: "comment"; id: string; path: string; author: string };

/**
 * "Yashirish" for teachers and administrators (backend D-115): asks first, then hides the thread
 * (and returns to the forum) or the comment. There is no undo here; an administrator restores it.
 */
export function HideButton(props: Props) {
  const t = useTranslations("moderation");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const thread = props.kind === "thread";

  const hide = () =>
    start(async () => {
      const outcome = thread ? await hideThread(props.id) : await hideComment(props.id, props.path);
      setResult(outcome);
      if (!outcome.ok) return;
      setOpen(false);
      toast({ tone: "success", title: t(thread ? "threadHidden" : "commentHidden") });
      if (thread) router.replace(communityHref("forum"));
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setResult(null);
      }}
    >
      <DialogTrigger asChild>
        {thread ? (
          <Button variant="danger-outline" size="compact" className="self-start">
            {t("hideThread")}
          </Button>
        ) : (
          <button
            type="button"
            aria-label={t("hideComment", { author: props.author })}
            className="touch-target text-13 text-subtle hover:text-danger focus-visible:outline-accent rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("hide")}
          </button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t(thread ? "threadTitle" : "commentTitle")}</DialogTitle>
        <DialogDescription>{t(thread ? "threadText" : "commentText")}</DialogDescription>
        <FormError result={result} />
        <div className="flex flex-wrap justify-end gap-2.5">
          <DialogClose asChild>
            <Button variant="outline" size="md">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button variant="danger-solid" size="md" loading={pending} onClick={hide}>
            {t("hide")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

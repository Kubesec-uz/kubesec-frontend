"use client";

import { Dialog, DialogTrigger, FeedbackIcon } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FeedbackDialog } from "@/components/feedback/feedback-dialog";
import { offersFeedback } from "@/lib/feedback";

/**
 * The small button at the bottom right of every page that opens the feedback dialog (step 22). It
 * lies under the bars, offers and messages that use that corner, and is not on the screens people
 * work in to their edges (`offersFeedback`, D-19.97). Not designed: the round icon button.
 */
export function FeedbackButton() {
  const t = useTranslations("feedback");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (!offersFeedback(pathname)) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={t("open")}
        title={t("open")}
        className="border-line-strong bg-card text-body shadow-raised hover:border-line-stronger hover:text-fg press fixed right-4 bottom-4 z-30 inline-flex size-11 items-center justify-center rounded-full border sm:right-6 sm:bottom-6 print:hidden"
      >
        <FeedbackIcon size={20} />
      </DialogTrigger>
      <FeedbackDialog pathname={pathname} onSent={() => setOpen(false)} />
    </Dialog>
  );
}

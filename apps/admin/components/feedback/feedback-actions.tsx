"use client";

import type { Schemas } from "@kubesec/api-client";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import { deleteFeedback, setFeedbackStatus } from "@/lib/actions/feedback";
import { outlineButton } from "@/lib/buttons";

/** Done or open again, and delete, which asks first. */
export function FeedbackActions({ id, status }: { id: string; status: Schemas["FeedbackStatus"] }) {
  const t = useTranslations("feedback");
  const next = status === "open" ? "done" : "open";
  return (
    <div className="flex flex-wrap items-start gap-2.5">
      <ActionButton {...outlineButton} run={() => setFeedbackStatus(id, next)}>
        {t(status === "open" ? "markDone" : "reopen")}
      </ActionButton>
      <ActionButton
        {...outlineButton}
        run={() => deleteFeedback(id)}
        confirm={{ title: t("deleteTitle"), text: t("deleteText"), action: t("delete") }}
      >
        {t("delete")}
      </ActionButton>
    </div>
  );
}

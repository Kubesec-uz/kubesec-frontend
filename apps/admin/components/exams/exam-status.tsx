"use client";

import type { Schemas } from "@kubesec/api-client";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import { updateExam } from "@/lib/actions/exams";
import { outlineButton } from "@/lib/buttons";

export function ExamStatus({ id, status }: { id: string; status: Schemas["ExamStatus"] }) {
  const t = useTranslations("examBuilder");
  return status === "published" ? (
    <ActionButton {...outlineButton} run={() => updateExam(id, { status: "draft" })}>
      {t("unpublish")}
    </ActionButton>
  ) : (
    <ActionButton run={() => updateExam(id, { status: "published" })}>{t("publish")}</ActionButton>
  );
}

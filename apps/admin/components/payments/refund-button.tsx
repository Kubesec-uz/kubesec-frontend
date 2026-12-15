"use client";

import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ReasonDialog } from "@/components/forms/ask-dialog";
import { refundPayment } from "@/lib/actions/payments";

export function RefundButton({ id, amount }: { id: string; amount: string }) {
  const t = useTranslations("payment");
  const [open, setOpen] = useState(false);
  return (
    <ReasonDialog
      open={open}
      onOpenChange={setOpen}
      trigger={<Button variant="danger-outline">{t("refund")}</Button>}
      title={t("refundTitle", { amount })}
      text={t("refundText")}
      action={t("refundConfirm")}
      run={(reason) => refundPayment(id, reason)}
    />
  );
}

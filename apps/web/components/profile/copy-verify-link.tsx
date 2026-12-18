"use client";

import { CopyButton, toast } from "@kubesec/ui";
import { useTranslations } from "next-intl";

/** "Havolani nusxalash" on the certificates page: the button says "Nusxalandi" and a blue toast
 * confirms it (Interactions and Toasts boards). */
export function CopyVerifyLink({ text, label }: { text: string; label: string }) {
  const t = useTranslations("certificates");
  return (
    <CopyButton
      text={text}
      label={label}
      copiedLabel={t("copied")}
      className="px-[22px] font-normal"
      onCopied={() =>
        toast({ tone: "info", title: t("linkCopied"), description: t("linkCopiedText") })
      }
    />
  );
}

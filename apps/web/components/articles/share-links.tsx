"use client";

import { buttonVariants, cn, CopyButton } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

const pill = cn(buttonVariants({ variant: "outline", size: "md" }), "px-[22px] py-3 font-normal");

/** "Ulashish:" row of ArticleDetail.dc.html. Share URLs need the page's absolute address. */
export function ShareLinks({ title }: { title: string }) {
  const t = useTranslations("articleDetail");
  // The page URL; empty during server rendering.
  const url = useSyncExternalStore(
    noSubscribe,
    () => window.location.href,
    () => "",
  );
  const encoded = encodeURIComponent(url);

  return (
    <div className="border-line flex flex-wrap items-center gap-2.5 border-y py-4">
      <span className="text-14 text-subtle">{t("share")}</span>
      <a
        className={pill}
        href={`https://t.me/share/url?url=${encoded}&text=${encodeURIComponent(title)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("telegram")}
      </a>
      <a
        className={pill}
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("linkedin")}
      </a>
      <CopyButton
        size="md"
        className="px-[22px] py-3 font-normal"
        text={() => window.location.href}
        label={t("copyLink")}
        copiedLabel={t("copied")}
      />
    </div>
  );
}

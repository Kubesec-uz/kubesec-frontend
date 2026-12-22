"use client";

import { Button } from "@kubesec/ui";
import { useLocale } from "next-intl";
import { useId, useState, useTransition } from "react";
import { answerLocaleOffer } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * The offer's card (D-19.50) at the bottom of the window. Yes saves the picked language and moves
 * the page to it; no keeps the profile's and the page. Either way it goes, for good.
 */
export function LocaleOfferCard({
  offer,
  title,
  text,
  accept,
  keep,
  failed,
}: {
  offer: Locale;
  title: string;
  text: string;
  accept: string;
  keep: string;
  failed: string;
}) {
  const page = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const heading = useId();
  const [open, setOpen] = useState(true);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  if (!open) return null;

  const answer = (yes: boolean) =>
    startTransition(async () => {
      const saved = await answerLocaleOffer(yes);
      if (!saved) {
        setError(true);
        return;
      }
      setOpen(false);
      if (yes && saved !== page) {
        router.replace(`${pathname}${window.location.search}`, { locale: saved });
      }
    });

  return (
    <section
      aria-labelledby={heading}
      lang={offer}
      aria-busy={pending || undefined}
      className="bg-card shadow-raised border-line-strong fixed inset-x-4 bottom-4 z-50 rounded-[14px] border p-5 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[420px]"
    >
      <h2 id={heading} className="text-16 text-fg m-0 font-semibold">
        {title}
      </h2>
      <p className="text-14 text-muted mt-1.5 mb-0 leading-[1.5]">{text}</p>
      {error ? (
        <p role="alert" className="text-14 text-warning mt-2 mb-0">
          {failed}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => answer(true)}>
          {accept}
        </Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => answer(false)}>
          {keep}
        </Button>
      </div>
    </section>
  );
}

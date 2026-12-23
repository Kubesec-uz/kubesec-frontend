"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { useRouter } from "@/i18n/navigation";
import { unlockHint } from "@/lib/actions/ctf";
import type { ContentLang } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import type { ActionResult } from "@kubesec/api-client/result";

type Hint = Schemas["HintView"] & {
  /** The hint's time has not come yet (decided on the server, so both renders agree). */
  waiting: boolean;
};

/**
 * The challenge's hints. Each is taken explicitly, also a free one (backend D-235); one that
 * costs points asks once more before it is charged. A hint with a time opens from that time on.
 */
export function HintList({
  slug,
  challenge,
  hints,
  canUnlock,
  lang,
}: {
  slug: string;
  challenge: string;
  hints: Hint[];
  /** Hints are taken while the event runs, by a participant who has not solved the challenge. */
  canUnlock: boolean;
  lang: ContentLang;
}) {
  const t = useTranslations("ctfEvent.hints");
  const f = useFormat();
  const router = useRouter();
  const [opened, setOpened] = useState<Record<string, string>>({});
  const [asking, setAsking] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ hint: string; result: ActionResult } | null>(null);
  const [pending, startTransition] = useTransition();

  const take = (hint: string) =>
    startTransition(async () => {
      setFailure(null);
      const result = await unlockHint(slug, challenge, hint);
      setAsking(null);
      if (!result.ok) {
        setFailure({ hint, result });
        return;
      }
      setOpened((known) => ({ ...known, [hint]: result.data.body }));
      router.refresh();
    });

  return (
    <ol aria-label={t("title")} className="m-0 flex list-none flex-col gap-2.5 p-0">
      {hints.map((hint, i) => {
        const body = hint.body ?? opened[hint.id];
        const free = hint.cost === 0;
        return (
          <li
            key={hint.id}
            className="border-line-strong bg-surface flex flex-col gap-2.5 rounded-lg border p-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-14 text-fg font-semibold">{t("item", { n: i + 1 })}</span>
              <span className="text-13 text-muted">
                {free ? t("free") : t("cost", { n: hint.cost })}
              </span>
            </div>
            {body !== undefined && body !== null ? (
              <p lang={lang} className="text-15 text-body m-0 leading-[1.6] whitespace-pre-line">
                {body}
              </p>
            ) : hint.waiting && hint.availableAt ? (
              <p className="text-14 text-muted m-0">
                {t("availableAt", { time: f.dateTime(hint.availableAt) })}
              </p>
            ) : !canUnlock ? (
              <p className="text-14 text-muted m-0">{t("closed")}</p>
            ) : asking === hint.id ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-14 text-warning">{t("confirm", { n: hint.cost })}</span>
                <Button size="compact" loading={pending} onClick={() => take(hint.id)}>
                  {t("confirmYes")}
                </Button>
                <Button
                  size="compact"
                  variant="outline"
                  disabled={pending}
                  onClick={() => setAsking(null)}
                >
                  {t("confirmNo")}
                </Button>
              </div>
            ) : (
              <Button
                size="compact"
                variant="outline"
                className="self-start"
                loading={pending && free}
                disabled={pending}
                onClick={() => (free ? take(hint.id) : setAsking(hint.id))}
              >
                {free ? t("openFree") : t("open", { n: hint.cost })}
              </Button>
            )}
            {failure?.hint === hint.id ? <FormError result={failure.result} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

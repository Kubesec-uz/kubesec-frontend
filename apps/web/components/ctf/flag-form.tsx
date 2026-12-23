"use client";

import { Button, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { useProblemText } from "@/components/form-error";
import { useRouter } from "@/i18n/navigation";
import { submitFlag, type FlagAnswer } from "@/lib/actions/ctf";

/**
 * The flag form. What is typed is never kept: the field is not controlled by React state, it is
 * read once when the form is sent and emptied at once, and the answer carries no part of it. A
 * wrong flag gets one neutral sentence, whatever was typed (no "close", no "almost"); a try over
 * the limit says how many seconds to wait and counts them down.
 */
export function FlagForm({
  slug,
  challenge,
  solved,
}: {
  slug: string;
  challenge: string;
  /** The caller (or their team) has solved it: the form gives way to that message. */
  solved: boolean;
}) {
  const t = useTranslations("ctfEvent.flag");
  const problemText = useProblemText();
  const router = useRouter();
  const [answer, setAnswer] = useState<FlagAnswer | null>(null);
  const [pending, startTransition] = useTransition();
  /** Seconds left of a rate limit; 0 when tries are taken again. */
  const [wait, setWait] = useState(0);
  const until = useRef(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setInterval(() => {
      setWait(Math.max(0, Math.ceil((until.current - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [wait]);

  const blocked = wait > 0;
  if (solved) {
    return (
      <p role="status" className="text-14 text-green-light m-0 font-semibold">
        {answer?.kind === "correct" && answer.points !== null
          ? t("correctPoints", { n: answer.points })
          : t("solved")}
        {answer?.kind === "correct" && answer.firstBlood ? ` ${t("firstBlood")}` : ""}
      </p>
    );
  }
  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || blocked) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        form.reset();
        setAnswer(null);
        startTransition(async () => {
          const result = await submitFlag(slug, challenge, data);
          if (result.kind === "rateLimited") {
            until.current = Date.now() + result.seconds * 1000;
            setWait(result.seconds);
          }
          setAnswer(result);
          if (result.kind === "correct") router.refresh();
        });
      }}
    >
      <Field label={t("label")} hint={t("hint")}>
        <Input
          name="flag"
          required
          maxLength={512}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="KUBESEC{…}"
          className="font-mono"
        />
      </Field>
      <div role="status" className="text-14 flex flex-col gap-1 empty:hidden">
        {answer?.kind === "correct" ? (
          <span className="text-green-light font-semibold">
            {answer.points === null ? t("correct") : t("correctPoints", { n: answer.points })}
            {answer.firstBlood ? ` ${t("firstBlood")}` : ""}
          </span>
        ) : null}
        {answer?.kind === "wrong" ? <span className="text-warning">{t("wrong")}</span> : null}
        {blocked ? <span className="text-warning">{t("rateLimited", { n: wait })}</span> : null}
        {answer?.kind === "failed" ? (
          <span className="text-warning">{problemText(answer.failure)}</span>
        ) : null}
      </div>
      <Button type="submit" size="md" loading={pending} disabled={blocked} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}

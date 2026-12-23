"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, Field, Input, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ActionButton } from "@/components/forms/action-button";
import { setChallengeFlag, setChallengeStatus } from "@/lib/actions/ctf";
import { outlineButton } from "@/lib/buttons";
import { asFlagKind, CHALLENGE_STATUSES, CTF_LIMITS, FLAG_KINDS } from "@/lib/ctf";
import { challengeStatusTone } from "@/lib/tones";

type Challenge = Schemas["AdminChallenge"];

/**
 * The flag: how it is checked, its value and its rules. The value can only be written. The API
 * hashes it at once and never sends it back, so this form shows "flag set" and an empty field;
 * the field is not kept in React state, it is read when the form is sent and emptied before the
 * request leaves. Changing the rules of a static or pattern flag needs the value again, because
 * the stored hash was made with the old rules.
 */
export function ChallengeFlagForm({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf.flag");
  const [kind, setKind] = useState<Schemas["FlagKind"]>(challenge.flagKind);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const value = useRef<HTMLInputElement>(null);
  const dynamic = kind === "dynamic";

  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const form = new FormData(event.currentTarget);
        const typed = String(form.get("value") ?? "");
        if (value.current) value.current.value = "";
        if (!dynamic && typed.trim() === "") {
          setResult({ ok: false, error: "validation", fields: ["flag.value"] });
          return;
        }
        const flag: Schemas["FlagInput"] = {
          kind,
          caseSensitive: form.get("caseSensitive") === "on",
          trim: form.get("trim") === "on",
          ...(dynamic ? {} : { value: typed }),
        };
        setResult(null);
        startTransition(async () => {
          const answer = await setChallengeFlag(challenge.id, flag);
          startTransition(() => setResult(answer));
        });
      }}
    >
      <p className="text-14 text-body m-0 flex flex-wrap items-center gap-2.5">
        <Badge data-testid="flag-state" tone={challenge.flagSet ? "green" : "warning"}>
          {challenge.flagSet ? t("set") : t("unset")}
        </Badge>
        <span className="text-muted">{t(`kindNow.${challenge.flagKind}`)}</span>
      </p>
      <Field label={t("kind")} hint={t(`kindHint.${kind}`)}>
        <Select
          size="md"
          name="kind"
          value={kind}
          onChange={(event) => setKind(asFlagKind(event.target.value) ?? "static")}
        >
          {FLAG_KINDS.map((option) => (
            <option key={option} value={option}>
              {t(`kinds.${option}`)}
            </option>
          ))}
        </Select>
      </Field>
      {dynamic ? null : (
        <Field label={kind === "regex" ? t("pattern") : t("value")} hint={t("valueHint")}>
          <Input
            ref={value}
            size="md"
            name="value"
            maxLength={kind === "regex" ? CTF_LIMITS.pattern : CTF_LIMITS.flag}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="font-mono"
          />
        </Field>
      )}
      <div className="flex flex-wrap gap-x-7 gap-y-2.5">
        <label className="text-14 text-body flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            name="caseSensitive"
            defaultChecked={challenge.flagCaseSensitive}
            className="accent-accent size-[18px]"
          />
          {t("caseSensitive")}
        </label>
        <label className="text-14 text-body flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            name="trim"
            defaultChecked={challenge.flagTrim}
            className="accent-accent size-[18px]"
          />
          {t("trim")}
        </label>
      </div>
      <span role="status" className="text-14 text-green-light empty:hidden">
        {result?.ok && !pending ? t("saved") : null}
      </span>
      <FormError result={result} />
      <Button type="submit" loading={pending} className="self-start">
        {t("save")}
      </Button>
    </form>
  );
}

/**
 * Draft, published, archived. Only a published challenge can be put into an event; the API
 * refuses to publish one without a flag, or an instance challenge whose template is not published.
 */
export function ChallengeStatus({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf");
  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-14 text-body m-0 flex flex-wrap items-center gap-2.5">
        <Badge data-testid="challenge-status" tone={challengeStatusTone[challenge.status]}>
          {t(`statuses.${challenge.status}`)}
        </Badge>
        <span className="text-muted">{t(`challenge.statusText.${challenge.status}`)}</span>
      </p>
      <div className="flex flex-wrap items-start gap-2.5">
        {CHALLENGE_STATUSES.filter((status) => status !== challenge.status).map((status) => (
          <ActionButton
            key={status}
            run={() => setChallengeStatus(challenge.id, status)}
            {...(status === "published" ? {} : outlineButton)}
          >
            {t(`challenge.moves.${status}`)}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}

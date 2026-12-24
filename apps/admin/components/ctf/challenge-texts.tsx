"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  Badge,
  Button,
  Field,
  Input,
  SaveStatus,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { RichTextField } from "@/components/content/pages/rich-text-field";
import { FormError } from "@/components/form-error";
import { Repeater } from "@/components/forms/repeater";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { localeNames, locales, type Locale } from "@/i18n/config";
import { saveChallengeHints, saveChallengeTexts } from "@/lib/actions/ctf";
import {
  challengeTexts,
  CTF_LIMITS,
  emptyHint,
  hintFields,
  isWritten,
  toHintDraft,
  toTranslation,
  type ChallengeTexts,
  type HintFields,
} from "@/lib/ctf";

type Challenge = Schemas["AdminChallenge"];

const refusal = (fields: string[]): ActionResult => ({ ok: false, error: "validation", fields });

/** Runs a save and keeps what it answered, for the status line under a form. */
export function useSave() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (save: () => Promise<ActionResult>, saved?: () => void) => {
    setResult(null);
    startTransition(async () => {
      const answer = await save();
      startTransition(() => {
        setResult(answer);
        if (answer.ok) saved?.();
      });
    });
  };
  return { result, pending, run, fail: (fields: string[]) => setResult(refusal(fields)) };
}

export function SaveLine({ pending, result }: { pending: boolean; result: ActionResult | null }) {
  const t = useTranslations("form");
  return (
    <div className="contents">
      <SaveStatus
        className="empty:hidden"
        saving={pending}
        savingLabel={t("saving")}
        saved={Boolean(result?.ok)}
        savedLabel={t("saved")}
      />
      <FormError result={result} />
    </div>
  );
}

/** One tab per language; a language nothing is written in is marked on its tab. */
export function LanguageTabs({
  label,
  missing,
  children,
}: {
  label: string;
  missing: (locale: Locale) => boolean;
  children: (locale: Locale) => ReactNode;
}) {
  const t = useTranslations("ctf");
  return (
    <Tabs defaultValue="uz" variant="section" size="md">
      <TabsList aria-label={label}>
        {locales.map((locale) => (
          <TabsTrigger key={locale} value={locale} data-language={locale}>
            <span lang={locale}>{localeNames[locale]}</span>
            {missing(locale) ? (
              <Badge
                data-testid="missing-language"
                tone="warning"
                variant="soft"
                size="sm"
                className="ml-2"
              >
                {t("missing")}
              </Badge>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {locales.map((locale) => (
        // Every language stays in the page, so what is typed in one is not lost in another.
        <TabsContent
          key={locale}
          value={locale}
          forceMount
          className="data-[state=inactive]:hidden"
        >
          <div className="flex flex-col gap-3.5 pt-3.5">{children(locale)}</div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/**
 * Title and description per language. Uzbek is the challenge itself and is required; Russian and
 * English are saved once they have a title, and a learner who reads in a language without a text
 * gets the Uzbek one. The description is written like a page's rich text (@kubesec/content-editor).
 */
export function ChallengeTextsForm({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf.challenge");
  const [texts, setTexts] = useState<ChallengeTexts>(() => challengeTexts(challenge));
  const [dirty, setDirty] = useState(false);
  const { result, pending, run, fail } = useSave();
  const had = (locale: Locale) => challenge.translations.some((item) => item.locale === locale);
  const change = (locale: Locale, changed: Partial<ChallengeTexts[Locale]>) => {
    setTexts((old) => ({ ...old, [locale]: { ...old[locale], ...changed } }));
    setDirty(true);
  };

  const save = () => {
    if (!isWritten(texts.uz)) return fail(["title"]);
    // A translation cannot be taken away again, so one that exists keeps its title.
    const emptied = (["ru", "en"] as const).find(
      (locale) =>
        !isWritten(texts[locale]) && (had(locale) || texts[locale].description.trim() !== ""),
    );
    if (emptied) return fail([`translations.${emptied}.title`]);
    run(
      () =>
        saveChallengeTexts(challenge.id, {
          uz: toTranslation(texts.uz),
          ...(isWritten(texts.ru) ? { ru: toTranslation(texts.ru) } : {}),
          ...(isWritten(texts.en) ? { en: toTranslation(texts.en) } : {}),
        }),
      () => setDirty(false),
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <LanguageTabs label={t("languages")} missing={(locale) => !isWritten(texts[locale])}>
        {(locale) => (
          <>
            <Field label={t("title")} hint={locale === "uz" ? undefined : t("translationHint")}>
              <Input
                size="md"
                lang={locale}
                maxLength={200}
                value={texts[locale].title}
                onChange={(event) => change(locale, { title: event.target.value })}
              />
            </Field>
            <RichTextField
              lang={locale}
              value={texts[locale].description}
              onChange={(description) => change(locale, { description })}
            />
          </>
        )}
      </LanguageTabs>
      <SaveLine pending={pending} result={result} />
      <Button type="button" loading={pending} className="self-start" onClick={save}>
        {t("saveTexts")}
      </Button>
      <UnsavedGuard dirty={dirty} />
    </div>
  );
}

/**
 * The challenge's hints, in order. Each has its text in Uzbek (required) and, when written, in
 * Russian and English, a cost in points (0 is free) and, when set, the minutes after the
 * event's start before it can be taken. Saving replaces the list; a hint that stays keeps the
 * unlocks learners already paid for.
 */
export function ChallengeHintsForm({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf.hints");
  const [hints, setHints] = useState<HintFields[]>(() => challenge.hints.map(hintFields));
  const [dirty, setDirty] = useState(false);
  const { result, pending, run, fail } = useSave();

  const save = () => {
    const drafts = hints.map(toHintDraft);
    const bad = drafts.findIndex((draft) => draft === null);
    if (bad !== -1) return fail([`hints.${bad + 1}`]);
    run(
      async () => {
        const answer = await saveChallengeHints(
          challenge.id,
          drafts.filter((draft) => draft !== null),
        );
        // New hints now have their ids: the next save keeps them instead of making them again.
        if (answer.ok) setHints(answer.data.map(hintFields));
        return answer;
      },
      () => setDirty(false),
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <Repeater
        label={t("list")}
        items={hints}
        onChange={(next) => {
          setHints(next);
          setDirty(true);
        }}
        itemLabel={(n) => t("item", { n })}
        addLabel={t("add")}
        empty={emptyHint}
        max={CTF_LIMITS.hints}
      >
        {(hint, change) => <HintFieldset hint={hint} change={change} />}
      </Repeater>
      <SaveLine pending={pending} result={result} />
      <Button type="button" loading={pending} className="self-start" onClick={save}>
        {t("save")}
      </Button>
      <UnsavedGuard dirty={dirty} />
    </div>
  );
}

const BODY = { uz: "body", ru: "bodyRu", en: "bodyEn" } as const;

/** The fields of one hint: the text per language, the cost, the wait. */
export function HintFieldset({
  hint,
  change,
}: {
  hint: HintFields;
  change: (changed: Partial<HintFields>) => void;
}) {
  const t = useTranslations("ctf.hints");
  return (
    <>
      <LanguageTabs label={t("languages")} missing={(locale) => hint[BODY[locale]].trim() === ""}>
        {(locale) => (
          <Field label={t("body")} hint={locale === "uz" ? t("bodyHint") : t("bodyOptional")}>
            <Textarea
              lang={locale}
              rows={3}
              maxLength={2000}
              value={hint[BODY[locale]]}
              onChange={(event) => change({ [BODY[locale]]: event.target.value })}
            />
          </Field>
        )}
      </LanguageTabs>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-3.5">
        <Field label={t("cost")} hint={t("costHint")}>
          <Input
            size="md"
            type="number"
            min={0}
            value={hint.cost}
            onChange={(event) => change({ cost: event.target.value })}
          />
        </Field>
        <Field label={t("wait")} hint={t("waitHint")}>
          <Input
            size="md"
            type="number"
            min={0}
            value={hint.unlockAfterMinutes}
            onChange={(event) => change({ unlockAfterMinutes: event.target.value })}
          />
        </Field>
      </div>
    </>
  );
}

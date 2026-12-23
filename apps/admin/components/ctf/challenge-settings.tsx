"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input, Select } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm } from "@/components/forms/action-form";
import { SelectField } from "@/components/forms/select-field";
import { createChallenge, saveChallenge } from "@/lib/actions/ctf";
import {
  asCategory,
  asChallengeKind,
  asDifficulty,
  asScoring,
  CATEGORIES,
  CHALLENGE_KINDS,
  CTF_LIMITS,
  DIFFICULTIES,
  dynamicValue,
  isCtfSlug,
  SCORINGS,
} from "@/lib/ctf";
import { list, number, text } from "@/lib/form";
import { formatsFor } from "@/lib/format";

type Challenge = Schemas["AdminChallenge"];
export type TemplateChoice = { id: string; title: string };

const invalid = (...fields: string[]): ActionResult => ({
  ok: false,
  error: "validation",
  fields,
});

/**
 * The fields every language shares: what kind of challenge it is, where it is filed, what it is
 * worth. Without `challenge` it is the form of a new one, which also asks for the Uzbek title
 * and the slug (the slug cannot change later). An `instance` challenge names the lab template
 * its environment is started from.
 */
export function ChallengeSettings({
  challenge,
  templates,
}: {
  challenge?: Challenge;
  templates: TemplateChoice[];
}) {
  const t = useTranslations("ctf.challenge");
  const tc = useTranslations("ctf");
  const f = formatsFor(useLocale());
  const [kind, setKind] = useState<Schemas["ChallengeKind"]>(challenge?.kind ?? "static");
  const [scoring, setScoring] = useState<Schemas["Scoring"]>(challenge?.scoring ?? "static");
  const [curve, setCurve] = useState({
    points: challenge?.points ?? 100,
    min: challenge?.minPoints ?? 50,
    decay: challenge?.decay ?? 10,
  });

  const save = async (form: FormData): Promise<ActionResult> => {
    const category = asCategory(text(form, "category"));
    const difficulty = asDifficulty(text(form, "difficulty"));
    const points = number(form, "points");
    const tags = list(text(form, "tags"), ",");
    if (!category || !difficulty) return invalid("category");
    if (points === null || !Number.isInteger(points) || points < 1) return invalid("points");
    if (tags.length > CTF_LIMITS.tags) return invalid("tags");
    const templateId = kind === "instance" ? text(form, "templateId") || null : null;
    if (kind === "instance" && !templateId) return invalid("templateId");
    const dynamic = scoring === "dynamic";
    const minPoints = dynamic ? number(form, "minPoints") : null;
    const decay = dynamic ? number(form, "decay") : null;
    if (dynamic && (minPoints === null || minPoints < 1 || minPoints > points)) {
      return invalid("minPoints");
    }
    if (dynamic && (decay === null || decay < 1)) return invalid("decay");
    const shared = {
      kind,
      category,
      difficulty,
      author: text(form, "author") || null,
      tags,
      templateId,
      scoring,
      points,
      minPoints,
      decay,
    };
    if (challenge) return saveChallenge(challenge.id, shared);
    const title = text(form, "title");
    const slug = text(form, "slug");
    if (!title) return invalid("title");
    if (!isCtfSlug(slug)) return invalid("slug");
    return createChallenge({ ...shared, title, slug });
  };

  const number_ = (key: keyof typeof curve) => (event: { target: { value: string } }) =>
    setCurve((old) => ({ ...old, [key]: Number(event.target.value) || 0 }));

  return (
    <ActionForm save={save}>
      {(pending) => (
        <>
          {challenge ? null : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3.5">
              <Field label={t("titleUz")}>
                <Input size="md" name="title" lang="uz" required maxLength={200} />
              </Field>
              <Field label={t("slug")} hint={t("slugHint")}>
                <Input
                  size="md"
                  name="slug"
                  required
                  maxLength={120}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="font-mono"
                />
              </Field>
            </div>
          )}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
            <Field label={t("kind")} hint={t(`kindHint.${kind}`)}>
              <Select
                size="md"
                name="kind"
                value={kind}
                onChange={(event) => setKind(asChallengeKind(event.target.value) ?? "static")}
              >
                {CHALLENGE_KINDS.map((option) => (
                  <option key={option} value={option}>
                    {tc(`kinds.${option}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <SelectField
              name="category"
              label={t("category")}
              options={CATEGORIES}
              optionLabel={(option) => tc(`categories.${option}`)}
              defaultValue={challenge?.category ?? "misc"}
            />
            <SelectField
              name="difficulty"
              label={t("difficulty")}
              options={DIFFICULTIES}
              optionLabel={(option) => tc(`difficulties.${option}`)}
              defaultValue={challenge?.difficulty ?? "easy"}
            />
          </div>
          {kind === "instance" ? (
            <Field label={t("template")} hint={t("templateHint")}>
              <Select size="md" name="templateId" defaultValue={challenge?.templateId ?? ""}>
                <option value="">{t("templateNone")}</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id} lang="uz">
                    {template.title} ({template.id})
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
            <Field label={t("author")}>
              <Input
                size="md"
                name="author"
                lang="uz"
                maxLength={120}
                defaultValue={challenge?.author ?? ""}
              />
            </Field>
            <Field label={t("tags")} hint={t("tagsHint", { max: CTF_LIMITS.tags })}>
              <Input
                size="md"
                name="tags"
                lang="uz"
                defaultValue={challenge?.tags.join(", ") ?? ""}
              />
            </Field>
          </div>
          <fieldset className="m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0">
            <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("scoring")}</legend>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-3.5">
              <Field label={t("scoringKind")}>
                <Select
                  size="md"
                  name="scoring"
                  value={scoring}
                  onChange={(event) => setScoring(asScoring(event.target.value) ?? "static")}
                >
                  {SCORINGS.map((option) => (
                    <option key={option} value={option}>
                      {t(`scorings.${option}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={scoring === "dynamic" ? t("pointsStart") : t("points")}>
                <Input
                  size="md"
                  name="points"
                  type="number"
                  min={1}
                  max={100000}
                  required
                  defaultValue={curve.points}
                  onChange={number_("points")}
                />
              </Field>
              {scoring === "dynamic" ? (
                <>
                  <Field label={t("minPoints")}>
                    <Input
                      size="md"
                      name="minPoints"
                      type="number"
                      min={0}
                      required
                      defaultValue={curve.min}
                      onChange={number_("min")}
                    />
                  </Field>
                  <Field label={t("decay")} hint={t("decayHint")}>
                    <Input
                      size="md"
                      name="decay"
                      type="number"
                      min={1}
                      required
                      defaultValue={curve.decay}
                      onChange={number_("decay")}
                    />
                  </Field>
                </>
              ) : null}
            </div>
            {scoring === "dynamic" ? (
              <p data-testid="ctf-curve" className="text-13 text-subtle m-0">
                {t("curve", {
                  first: f.number(dynamicValue(curve.points, curve.min, curve.decay, 0)),
                  middle: f.number(
                    dynamicValue(curve.points, curve.min, curve.decay, Math.ceil(curve.decay / 2)),
                  ),
                  half: Math.ceil(curve.decay / 2),
                  last: f.number(dynamicValue(curve.points, curve.min, curve.decay, curve.decay)),
                  decay: curve.decay,
                })}
              </p>
            ) : null}
          </fieldset>
          <Button type="submit" loading={pending} className="self-start">
            {challenge ? t("saveSettings") : t("create")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

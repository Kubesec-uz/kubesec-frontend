"use client";

import { Badge, Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { routes } from "@/lib/routes";
import { usePlayStart } from "../play-start";
import type { CatalogueLab, Difficulty, LabStatus } from "./filters";

const DIFFICULTY_TONE: Record<Difficulty, "green" | "warning" | "danger"> = {
  easy: "green",
  medium: "warning",
  hard: "danger",
};

const STATUS_TONE: Record<LabStatus, "green" | "blue" | "muted"> = {
  passed: "green",
  in_progress: "blue",
  new: "muted",
};

/** The button of each status: start a new lab, go on with it, or do it again. */
const ACTION: Record<LabStatus, "start" | "continue" | "retry"> = {
  new: "start",
  in_progress: "continue",
  passed: "retry",
};

/** The CTA gradient starts, the white pill continues (as "DAVOM ETTIRISH"), outline repeats. */
const VARIANT = { start: "gradient", continue: "light", retry: "outline" } as const;

/**
 * One lab: difficulty, environment, title, what to do, minutes, KUBE points, the learner's status
 * and the button that fits it. "Davom etish" opens the live session when there is one; without
 * one it starts the lab again, as "Boshlash" and "Qayta ishlash" do. A lab the learner's plan does
 * not include leads to the plans.
 */
export function LabCard({ lab }: { lab: CatalogueLab }) {
  const t = useTranslations("labsCatalogue");
  const { start, starting, error } = usePlayStart();
  const titleId = `lab-${lab.templateId}`;
  const action = ACTION[lab.status];
  const label = lab.locked ? t("actions.locked") : t(`actions.${action}`);
  // The name says which lab: "Boshlash: Pod loglarini oʻqing".
  const name = `${label}: ${lab.title}`;
  return (
    <article
      aria-labelledby={titleId}
      className="border-line-strong bg-surface rounded-card flex w-full min-w-0 flex-col gap-3 border p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={DIFFICULTY_TONE[lab.difficulty]} size="sm">
          {t(`difficulty.${lab.difficulty}`)}
        </Badge>
        <span className="text-12 text-subtle">{t(`environment.${lab.environment}`)}</span>
        {lab.plan !== "free" ? (
          <Badge tone="blue" size="sm" className="ml-auto">
            {t("pro")}
          </Badge>
        ) : null}
      </div>
      <h3 id={titleId} className="text-16 text-fg m-0 leading-snug font-bold break-words">
        {lab.title}
      </h3>
      <p className="text-14 text-muted m-0 line-clamp-3 leading-[1.55] break-words">
        {lab.description}
      </p>
      <dl className="text-13 mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1">
        <div className="flex gap-1">
          <dt className="sr-only">{t("minutesLabel")}</dt>
          <dd className="text-body m-0 tabular-nums">
            <span aria-hidden="true" className="text-subtle">
              ◷{" "}
            </span>
            {t("minutes", { n: lab.estimatedMinutes })}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="sr-only">{t("pointsLabel")}</dt>
          <dd className="text-green-light m-0 font-semibold tabular-nums">
            {t("points", { n: lab.points })}
          </dd>
        </div>
      </dl>
      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <Badge tone={STATUS_TONE[lab.status]} variant="outline" size="sm">
          {lab.status === "passed" ? "✓ " : null}
          {t(`status.${lab.status}`)}
        </Badge>
        {lab.locked ? (
          <Button asChild variant="outline" size="sm" className="min-h-11 px-4">
            <Link href={routes.pricing} aria-label={name}>
              {label}
            </Link>
          </Button>
        ) : lab.status === "in_progress" && lab.sessionId ? (
          <Button asChild variant="light" size="sm" className="min-h-11 px-4">
            <Link href={routes.playSession(lab.sessionId)} aria-label={name}>
              {label}
            </Link>
          </Button>
        ) : (
          <Button
            size="sm"
            variant={VARIANT[action]}
            className="min-h-11 px-4"
            loading={starting !== null}
            aria-label={name}
            onClick={() => start(lab.templateId)}
          >
            {label}
          </Button>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-13 text-danger m-0">
          {error.text}
        </p>
      ) : null}
    </article>
  );
}

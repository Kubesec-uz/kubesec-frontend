"use client";

import { Badge, Button, ClockIcon, cn, PracticeIcon } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";
import { usePlayStart } from "../play-start";
import type { CatalogueLab, Difficulty, LabStatus } from "./filters";

const DIFFICULTY_TONE: Record<Difficulty, "green" | "warning" | "danger"> = {
  easy: "green",
  medium: "warning",
  hard: "danger",
};

/** The status line's colour: green done, amber going, grey new. */
const STATUS_CLASS: Record<LabStatus, string> = {
  passed: "text-green-light",
  in_progress: "text-warning",
  new: "text-subtle",
};

const STATUS_MARK: Record<LabStatus, string> = { passed: "✓ ", in_progress: "● ", new: "" };

/** The button of each status: start a new lab, go on with it, or do it again. */
const ACTION: Record<LabStatus, "start" | "continue" | "retry"> = {
  new: "start",
  in_progress: "continue",
  passed: "retry",
};

/** The board's buttons: a light pill starts, the gradient continues, an outline repeats. */
const BUTTON = {
  start: { variant: "light", className: "bg-nav-active tracking-[normal] hover:bg-fg" },
  continue: { variant: "gradient", className: "" },
  retry: { variant: "outline", className: "" },
} as const;

/** 36px pills of 13px semibold; the hit area stays 44px. */
const BUTTON_SIZE = "touch-target min-h-9 px-4 py-0 text-13 font-semibold";

/**
 * One lab (the v2.4 Labs board's card): difficulty and environment, title, what to do, minutes and
 * KUBE points, then the learner's status and the button that fits it. A lab in progress has an
 * amber edge. "Davom etish" opens the live session when there is one; without one it starts the
 * lab again, as "Boshlash" and "Qayta yechish" do. A lab the learner's plan does not include leads
 * to the plans.
 */
export function LabCard({ lab }: { lab: CatalogueLab }) {
  const t = useTranslations("labsCatalogue");
  const { start, starting, error } = usePlayStart();
  const titleId = `lab-${lab.templateId}`;
  const actionId = `lab-${lab.templateId}-action`;
  const lang = contentLang(lab);
  const action = ACTION[lab.status];
  const label = lab.locked ? t("actions.locked") : t(`actions.${action}`);
  // The name says which lab, "Boshlash Pod loglarini oʻqing": the action and the title, which
  // keeps its own language.
  const name = { id: actionId, "aria-labelledby": `${actionId} ${titleId}` };
  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "bg-surface rounded-card shadow-card-edge flex w-full min-w-0 flex-col gap-3 border p-[18px]",
        lab.status === "in_progress" ? "border-line-warning" : "border-line-strong",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Badge tone={DIFFICULTY_TONE[lab.difficulty]} className="rounded-pill py-[3px]">
            {t(`difficulty.${lab.difficulty}`)}
          </Badge>
          {lab.plan !== "free" ? (
            <Badge tone="blue" className="rounded-pill py-[3px]">
              {t("pro")}
            </Badge>
          ) : null}
        </span>
        <span className="text-12 text-subtle flex items-center gap-1.5">
          <PracticeIcon size={14} />
          {t(`environment.${lab.environment}`)}
        </span>
      </div>
      <h3
        id={titleId}
        lang={lang}
        className="font-heading text-17 text-fg m-0 leading-[1.3] font-bold break-words"
      >
        {lab.title}
      </h3>
      <p
        lang={lang}
        className="text-14 text-muted m-0 line-clamp-3 flex-1 leading-normal break-words"
      >
        {lab.description}
      </p>
      <dl className="text-13 text-subtle m-0 flex flex-wrap items-center gap-x-3.5 gap-y-1">
        <div className="flex items-center gap-[5px]">
          <dt className="sr-only">{t("minutesLabel")}</dt>
          <ClockIcon />
          <dd className="m-0 tabular-nums">{t("minutes", { n: lab.estimatedMinutes })}</dd>
        </div>
        <div className="flex">
          <dt className="sr-only">{t("pointsLabel")}</dt>
          <dd className="m-0 tabular-nums">
            <span aria-hidden="true">★ </span>
            {t("points", { n: lab.points })}
          </dd>
        </div>
      </dl>
      <div aria-hidden="true" className="bg-line h-px" />
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className={cn("text-13 font-semibold", STATUS_CLASS[lab.status])}>
          {STATUS_MARK[lab.status] ? (
            <span aria-hidden="true">{STATUS_MARK[lab.status]}</span>
          ) : null}
          {t(`status.${lab.status}`)}
        </span>
        {lab.locked ? (
          <Button asChild variant="outline" className={BUTTON_SIZE}>
            <Link href={routes.pricing} {...name}>
              {label}
            </Link>
          </Button>
        ) : lab.status === "in_progress" && lab.sessionId ? (
          <Button asChild variant="gradient" className={BUTTON_SIZE}>
            <Link href={routes.playSession(lab.sessionId)} {...name}>
              {label}
            </Link>
          </Button>
        ) : (
          <Button
            variant={BUTTON[action].variant}
            className={cn(BUTTON_SIZE, BUTTON[action].className)}
            loading={starting !== null}
            {...name}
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

"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Button,
  Card,
  cn,
  EmptyState,
  Field,
  Input,
  LabConditions,
  LabStateCard,
  ProgressBar,
  type LabConditionState,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CSSProperties, ReactNode } from "react";
import { CONTENT_LANG, type ContentLang } from "@/lib/content-lang";
import { labErrorText } from "@/lib/lab-errors";
import type { CheckRun, LabSession } from "@/lib/lab-session";
import { routes } from "@/lib/routes";

/** What the screen knows of a lab before (and besides) a session. */
export type LabInfo = {
  templateId: string;
  /** The lab lesson it counts for; `null` for a playground. */
  lessonId: string | null;
  /** The card's name (the template id). */
  name: string;
  title: string;
  description: string;
  kind: Schemas["EnvironmentKind"];
  ttlMinutes: number;
  tasks: Schemas["SessionTask"][];
  maxPoints: number;
  passPoints: number;
  hints: string[];
  /** The lesson is verified by an earlier passed session. */
  passed: boolean;
  /** The language of the title, description, tasks and hints; Uzbek when absent. */
  lang?: ContentLang;
};

/** The last five minutes warn (LabStates board, state 5). */
export const WARN_SECONDS = 5 * 60;

const STEP_STATE: Record<Schemas["StepState"], LabConditionState> = {
  done: "done",
  active: "running",
  pending: "todo",
  failed: "failed",
};

function useConditionLabels() {
  const t = useTranslations("lab.conditions");
  return { done: t("done"), running: t("running"), todo: t("todo"), failed: t("failed") };
}

/** Centres a state card over the terminal's place. */
function Layer({ children }: { children: ReactNode }) {
  return (
    <div className="bg-code absolute inset-0 z-10 flex items-center justify-center overflow-auto p-6">
      <div className="w-full max-w-[380px]">{children}</div>
    </div>
  );
}

/**
 * The terminal's place while there is no terminal: start, queue, provisioning steps, the error
 * and the end. `null` when the session is usable (the terminal shows).
 */
export function LabStage({
  lab,
  session,
  busy,
  back,
  onStart,
  onStop,
}: {
  lab: LabInfo;
  session: LabSession | null;
  busy: boolean;
  back: { href: string; label: string };
  onStart: () => void;
  onStop: () => void;
}) {
  const t = useTranslations("lab");
  const labels = useConditionLabels();
  const start = (label: string) => (
    <Button size="compact" className="px-[19px] font-semibold" loading={busy} onClick={onStart}>
      {label}
    </Button>
  );

  if (!session) {
    return (
      <Layer>
        <LabStateCard
          name={lab.name}
          status={t("start.status")}
          tone="muted"
          title={t("start.title")}
          titleId="lab-start"
          actions={start(t("start.action"))}
        >
          <p className="text-14 text-muted m-0">
            {t("start.text", { kind: t(`kinds.${lab.kind}`), minutes: lab.ttlMinutes })}
          </p>
        </LabStateCard>
      </Layer>
    );
  }

  switch (session.state) {
    case "queued":
      return (
        <Layer>
          <LabStateCard
            name={lab.name}
            status={t("queued.status")}
            tone="warning"
            title={t("queued.title", { n: session.queuePosition ?? 1 })}
            titleId="lab-queued"
            actions={
              <Button
                variant="outline"
                size="compact"
                className="px-[19px]"
                loading={busy}
                onClick={onStop}
              >
                {t("queued.cancel")}
              </Button>
            }
          >
            <p className="text-14 text-muted m-0">
              {t("queued.text")}
              {session.queueEtaMinutes ? ` ${t("queued.eta", { n: session.queueEtaMinutes })}` : ""}
            </p>
          </LabStateCard>
        </Layer>
      );
    case "provisioning": {
      const done = session.provisioning.filter((step) => step.state === "done").length;
      return (
        <Layer>
          <LabStateCard
            name={lab.name}
            status={t("provisioning.status")}
            tone="blue"
            title={t("provisioning.title")}
            titleId="lab-provisioning"
          >
            <LabConditions
              labels={labels}
              items={session.provisioning.map((step) => ({
                text:
                  step.key === "environment"
                    ? t(`provisioning.steps.environment.${session.kind}`)
                    : t(`provisioning.steps.${step.key}`),
                state: STEP_STATE[step.state],
              }))}
            />
            <ProgressBar
              value={(done / Math.max(1, session.provisioning.length)) * 100}
              label={t("provisioning.progress")}
            />
          </LabStateCard>
        </Layer>
      );
    }
    case "error": {
      const reason = labErrorText(session.errorCode);
      return (
        <Layer>
          <LabStateCard
            name={lab.name}
            status={t("error.status")}
            tone="danger"
            title={t("error.title")}
            titleId="lab-error"
            actions={
              <>
                <Button asChild variant="outline" size="compact" className="px-[19px]">
                  <Link href={routes.about}>{t("error.support")}</Link>
                </Button>
                {start(t("error.retry"))}
              </>
            }
          >
            <p className="text-14 text-muted m-0">
              {reason ? `${t(reason)} ` : null}
              {t("error.text", { code: session.errorCode ?? "LAB" })}
            </p>
          </LabStateCard>
        </Layer>
      );
    }
    case "expired":
    case "stopped":
      return (
        <Layer>
          <LabStateCard
            name={lab.name}
            status={t("ended.status")}
            tone="muted"
            title={t("ended.title")}
            titleId="lab-ended"
            actions={
              <>
                <Button asChild variant="outline" size="compact" className="px-[19px]">
                  <Link href={back.href}>{back.label}</Link>
                </Button>
                {start(t("ended.restart"))}
              </>
            }
          >
            <p className="text-14 text-muted m-0">
              {session.endReason === "expired" ||
              session.endReason === "paused" ||
              session.endReason === "admin"
                ? `${t(`ended.${session.endReason}`)} `
                : ""}
              {t(session.passed ? "ended.textDone" : "ended.text")}
            </p>
          </LabStateCard>
        </Layer>
      );
    default:
      return null;
  }
}

/** Every check of the lab, in template order, with its task's status. */
const checksOf = (tasks: Schemas["SessionTask"][]) => tasks.flatMap((task) => task.checks);

/**
 * Under the terminal: the last minutes, the check under way, what failed (the card shakes once,
 * gently), a run that could not decide, and the pass (D-127).
 */
export function LabStatusCards({
  lab,
  session,
  run,
  seconds,
  busy,
  back,
  onExtend,
  onCheck,
  onStop,
  onHints,
}: {
  lab: LabInfo;
  session: LabSession;
  run: CheckRun | null;
  /** Seconds left; `null` without an expiry. */
  seconds: number | null;
  busy: boolean;
  back: { href: string; label: string };
  onExtend: () => void;
  onCheck: () => void;
  onStop: () => void;
  onHints?: () => void;
}) {
  const t = useTranslations("lab");
  const labels = useConditionLabels();
  const lang = lab.lang ?? CONTENT_LANG;
  const checks = checksOf(session.tasks);
  const title = (checkId: string) => checks.find((check) => check.id === checkId)?.title ?? checkId;
  const warning = seconds !== null && seconds <= WARN_SECONDS && session.state !== "passed";
  const current = run && run.sessionId === session.id ? run : null;

  const conditions = (items: CheckRun["results"]) =>
    items.map((result) => ({
      text: (
        <span lang={lang} className="flex flex-col gap-1">
          <span>{title(result.checkId)}</span>
          {result.status !== "passed" && result.message ? (
            <span className="text-13 text-muted">{result.message}</span>
          ) : null}
        </span>
      ),
      state: (result.status === "passed" ? "done" : "failed") as LabConditionState,
    }));

  return (
    <div className="mx-6 mb-6 flex flex-col gap-3 empty:hidden">
      {warning ? (
        <LabStateCard
          name={lab.name}
          status={
            <span className="motion-pulse inline-block">
              {t("warning.status", { n: Math.ceil(seconds / 60) })}
            </span>
          }
          tone="warning"
          title={t("warning.title")}
          titleId="lab-warning"
          actions={
            session.extendsLeft > 0 ? (
              <Button
                size="compact"
                className="px-[19px] font-semibold"
                loading={busy}
                onClick={onExtend}
              >
                {t("warning.extend", { n: session.extendMinutes })}
              </Button>
            ) : undefined
          }
        >
          <p className="text-14 text-warning-pale m-0">{t("warning.text")}</p>
          <ProgressBar
            value={(seconds / WARN_SECONDS) * 100}
            fill="warning"
            label={t("warning.left")}
          />
        </LabStateCard>
      ) : null}
      {session.state === "checking" ? (
        <LabStateCard
          key="checking"
          name={lab.name}
          status={t("checking.status")}
          tone="blue"
          title={t("checking.title")}
          titleId="lab-checking"
        >
          <LabConditions
            labels={labels}
            items={checks.map((check, i) => {
              const result = current?.results.find((item) => item.checkId === check.id);
              const done = current?.results.length ?? 0;
              return {
                text: <span lang={lang}>{check.title}</span>,
                state: result
                  ? result.status === "passed"
                    ? "done"
                    : "failed"
                  : i === done
                    ? "running"
                    : "todo",
              };
            })}
          />
        </LabStateCard>
      ) : null}
      {session.state === "failed" && current?.state === "error" ? (
        <LabStateCard
          key="check-error"
          name={lab.name}
          status={t("checkError.status")}
          tone="warning"
          title={t("checkError.title")}
          titleId="lab-check-error"
          actions={
            <Button
              size="compact"
              className="px-[19px] font-semibold"
              loading={busy}
              onClick={onCheck}
            >
              {t("failed.recheck")}
            </Button>
          }
        >
          <p className="text-14 text-muted m-0">{t("checkError.text")}</p>
        </LabStateCard>
      ) : null}
      {session.state === "failed" && current && current.state !== "error" ? (
        <LabStateCard
          key={`failed-${current.id}`}
          name={lab.name}
          status={t("failed.status")}
          tone="danger"
          title={t("failed.title", {
            met: current.results.filter((result) => result.status === "passed").length,
            total: current.results.length,
          })}
          titleId="lab-failed"
          entrance="shake"
          style={{ "--ks-shake": "4px" } as CSSProperties}
          actions={
            <>
              {onHints && (session.hints.length > 0 || lab.hints.length > 0) ? (
                <Button variant="outline" size="compact" className="px-[19px]" onClick={onHints}>
                  {t("hint")}
                </Button>
              ) : null}
              <Button
                size="compact"
                className="px-[19px] font-semibold"
                loading={busy}
                onClick={onCheck}
              >
                {t("failed.recheck")}
              </Button>
            </>
          }
        >
          <LabConditions labels={labels} items={conditions(current.results)} />
        </LabStateCard>
      ) : null}
      {session.state === "passed" ? (
        <Card tone="success" radius="md" asChild>
          <section
            aria-labelledby="lab-passed"
            className="motion-up flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]"
          >
            <span className="flex min-w-0 flex-col gap-1">
              <span id="lab-passed" className="text-15 text-green-pale font-medium">
                {t("passed.title")}
              </span>
              <span className="text-13 text-muted">
                {t("passed.text", { points: session.points, max: session.maxPoints })}
              </span>
            </span>
            <span className="flex flex-wrap gap-2.5">
              <Button asChild variant="outline" size="sm" shape="rounded" className="px-[17px]">
                <Link href={back.href}>{back.label}</Link>
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                shape="rounded"
                className="text-danger-light px-[17px]"
                loading={busy}
                onClick={onStop}
              >
                {t("stop")}
              </Button>
            </span>
          </section>
        </Card>
      ) : null}
    </div>
  );
}

const MARK: Record<Schemas["CheckStatus"] | "running", { glyph: string; className: string }> = {
  passed: { glyph: "✓", className: "border-green text-green-light" },
  failed: { glyph: "✕", className: "border-danger text-danger" },
  error: { glyph: "!", className: "border-warning text-warning" },
  pending: { glyph: "", className: "border-line-strong" },
  running: { glyph: "…", className: "border-accent text-accent" },
};

/** The tasks with each check's status, and an input for every `answer` check. */
export function LabTasks({
  lang = CONTENT_LANG,
  tasks,
  run,
  checking,
  answers,
  onAnswer,
  answersOpen,
}: {
  /** The language of the tasks, checks and prompts. */
  lang?: ContentLang;
  tasks: Schemas["SessionTask"][];
  run: CheckRun | null;
  checking: boolean;
  answers: Record<string, string>;
  onAnswer: (checkId: string, value: string) => void;
  /** The inputs take values (the environment is usable and not passed). */
  answersOpen: boolean;
}) {
  const t = useTranslations("lab");
  return (
    <section aria-labelledby="lab-tasks" className="flex flex-col gap-2.5">
      <h2 id="lab-tasks" className="text-12 tracking-8 text-subtle m-0 font-semibold uppercase">
        {t("tasks")}
      </h2>
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {tasks.map((task, i) => (
          <li key={task.id} className="border-line bg-card flex gap-3.5 rounded-md border p-4">
            <span
              aria-hidden="true"
              className="border-accent text-13 text-accent flex size-[26px] shrink-0 items-center justify-center rounded-full border font-mono font-semibold"
            >
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <span lang={lang} className="text-15 text-body-alt leading-[1.5]">
                {task.text}
              </span>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {task.checks.map((check) => {
                  const result = run?.results.find((item) => item.checkId === check.id);
                  const status = checking && !result ? "running" : check.status;
                  const mark = MARK[status];
                  return (
                    <li key={check.id} className="flex flex-col gap-2">
                      <span className="text-14 text-body flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "text-12 mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border font-bold",
                            mark.className,
                          )}
                        >
                          {mark.glyph}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span>
                            <span lang={lang}>{check.title}</span>
                            <span className="sr-only">: {t(`marks.${status}`)}</span>
                          </span>
                          {check.status === "failed" && check.message ? (
                            <span lang={lang} className="text-13 text-danger-light">
                              {check.message}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-12 text-subtle font-mono whitespace-nowrap">
                          {t("points", { n: check.points })}
                        </span>
                      </span>
                      {check.prompt ? (
                        <Field
                          label={<span lang={lang}>{check.prompt}</span>}
                          className="text-13 pl-7"
                        >
                          <Input
                            name={`answer-${check.id}`}
                            maxLength={500}
                            autoComplete="off"
                            spellCheck={false}
                            className="font-mono"
                            disabled={!answersOpen}
                            value={answers[check.id] ?? ""}
                            onChange={(event) => onAnswer(check.id, event.target.value)}
                          />
                        </Field>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A lesson whose lab has no published template yet. */
export function LabNotReady() {
  const t = useTranslations("lab.notReady");
  return <EmptyState title={t("title")} description={t("text")} className="m-6" />;
}

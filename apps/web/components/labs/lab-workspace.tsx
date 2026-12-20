"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionFailure } from "@kubesec/api-client/result";
import {
  Breadcrumb,
  Button,
  Card,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  FocusHeader,
  LogoMark,
  TerminalPanel,
  TerminalStatus,
  toast,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { extendLab, runLabChecks, startLab, stopLab } from "@/lib/actions/labs";
import {
  clock,
  isLive,
  isUsable,
  secondsLeft,
  useLabSession,
  useNow,
  type LabSession,
} from "@/lib/lab-session";
import { routes } from "@/lib/routes";
import { LabNotReady, LabStage, LabStatusCards, LabTasks, type LabInfo } from "./lab-parts";
import { LabTerminal, type TerminalState } from "./lab-terminal";

const TERMINAL = "terminal";

type Crumb = { label: string; href?: string };
type Back = { href: string; label: string };

/** The message of each action's errors; the others say `other`. */
const ERRORS = {
  start: {
    conflict: "errors.start.conflict",
    rateLimited: "errors.start.rateLimited",
    unavailable: "errors.start.unavailable",
    planRequired: "errors.start.planRequired",
    notFound: "errors.start.notFound",
    other: "errors.start.other",
  },
  check: {
    conflict: "errors.check.conflict",
    rateLimited: "errors.check.rateLimited",
    validation: "errors.check.validation",
    other: "errors.check.other",
  },
  extend: {
    conflict: "errors.extend.conflict",
    rateLimited: "errors.extend.rateLimited",
    other: "errors.extend.other",
  },
  stop: { other: "errors.stop.other" },
} as const;
type Action = keyof typeof ERRORS;
type ErrorText = { [A in Action]: (typeof ERRORS)[A][keyof (typeof ERRORS)[A]] }[Action];

const errorText = (action: Action, failure: ActionFailure): ErrorText => {
  const texts: Partial<Record<string, ErrorText>> = ERRORS[action];
  return texts[failure.error] ?? ERRORS[action].other;
};

/**
 * Lab.dc.html and LabStates.dc.html: the tasks on the left, the terminal (and the lab's files)
 * on the right, the session's state over the terminal and under it. A lesson's lab and a
 * playground share it. The session follows its event stream (D-123); "Tekshirish" grades the
 * environment, never the commands typed (the answers of `answer` checks go with the run).
 */
export function LabWorkspace({
  lab,
  initial,
  crumbs,
  back,
  files = [],
  email,
  ready = true,
}: {
  lab: LabInfo;
  initial: LabSession | null;
  crumbs: Crumb[];
  /** Where "back" leads (the course, or the learner's servers). */
  back: Back;
  files?: Schemas["LabFile"][];
  /** For the "confirm your e-mail" notice. */
  email?: string | null;
  /** `false`: the lesson's lab has no published template yet. */
  ready?: boolean;
}) {
  const t = useTranslations("lab");
  const tc = useTranslations("common");
  const router = useRouter();
  const { session, run, expiring, replace, started } = useLabSession(initial);
  const [tab, setTab] = useState(TERMINAL);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hints, setHints] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gate, setGate] = useState(false);
  const [terminal, setTerminal] = useState<TerminalState>("connecting");
  const [busy, startTransition] = useTransition();
  const usable = session ? isUsable(session) : false;
  const live = session ? isLive(session) : false;
  const now = useNow(usable);
  const seconds = secondsLeft(session, now);
  const tasks = session?.tasks ?? lab.tasks;
  const hintList = session?.hints.length ? session.hints : lab.hints;

  const announce = useEffectEvent((minutes: number) =>
    toast({ tone: "warning", title: t("warning.toast", { n: minutes }) }),
  );
  useEffect(() => {
    if (expiring) announce(expiring.minutes);
  }, [expiring]);

  const fail = (action: Action, failure: ActionFailure) => setError(t(errorText(action, failure)));

  const start = () =>
    startTransition(async () => {
      setError(null);
      const result = await startLab(lab.templateId, lab.lessonId);
      if (!result.ok) {
        if (result.code === "email-unverified") setGate(true);
        else fail("start", result);
        return;
      }
      setAnswers({});
      setTab(TERMINAL);
      if (!lab.lessonId && session) router.push(routes.playSession(result.data.id));
      else replace(result.data);
    });

  const check = () => {
    if (!session) return;
    const filled = Object.fromEntries(
      Object.entries(answers)
        .map(([id, value]) => [id, value.trim()] as const)
        .filter(([, value]) => value),
    );
    startTransition(async () => {
      setError(null);
      const result = await runLabChecks(session.id, filled);
      if (result.ok) started(result.data);
      else fail("check", result);
    });
  };

  const extend = () => {
    if (!session) return;
    startTransition(async () => {
      setError(null);
      const result = await extendLab(session.id);
      if (result.ok) replace(result.data);
      else fail("extend", result);
    });
  };

  const stop = () => {
    if (!session) return;
    startTransition(async () => {
      setError(null);
      const result = await stopLab(session.id);
      if (result.ok) replace(result.data);
      else fail("stop", result);
    });
  };

  const showHints = () => {
    setHints(true);
    requestAnimationFrame(() => document.getElementById("lab-hints")?.focus());
  };

  const canCheck = session && (session.state === "ready" || session.state === "failed");

  return (
    <div className="flex min-h-screen flex-col">
      <FocusHeader
        className="gap-3"
        start={
          <div className="flex flex-wrap items-center gap-4">
            <Link href={routes.home} aria-label={tc("home")} className="flex">
              <LogoMark size="xl" />
            </Link>
            <Breadcrumb
              separator="slash"
              label={tc("breadcrumb")}
              currentClassName="text-fg font-semibold"
              items={crumbs}
              className="[&_li[aria-hidden]]:text-faint [&_ol]:gap-x-4"
              renderLink={(href, children) => (
                <Link href={href} className="hover:text-fg text-inherit">
                  {children}
                </Link>
              )}
            />
          </div>
        }
        end={
          <>
            {session && usable ? (
              <>
                {seconds !== null ? (
                  <span className="text-13 text-muted font-mono tabular-nums">
                    {t("status.left", { time: clock(seconds) })}
                  </span>
                ) : null}
                <TerminalStatus
                  dot="round"
                  tone={terminal === "open" ? "green" : "warning"}
                  pulse={terminal !== "open"}
                  className={`text-13 gap-2 font-mono ${terminal === "open" ? "text-green" : ""}`}
                >
                  {terminal === "open" ? t("status.ready") : t("status.connecting")}
                </TerminalStatus>
              </>
            ) : null}
            {session && live ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="danger-outline"
                    size="compact"
                    className="text-danger-light min-h-11"
                  >
                    {t("stop")}
                  </Button>
                </DialogTrigger>
                <DialogContent dismissible={false}>
                  <DialogTitle>{t("stopTitle")}</DialogTitle>
                  <DialogDescription>{t("stopText")}</DialogDescription>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline" size="md">
                        {t("cancel")}
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button variant="danger-solid" size="md" shape="rounded" onClick={stop}>
                        {t("confirmStop")}
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : (
              <Button asChild variant="outline" size="compact" className="min-h-11">
                <Link href={back.href}>{t("exit")}</Link>
              </Button>
            )}
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-wrap">
        <main className="border-line box-content flex max-w-[520px] min-w-0 flex-[1_1_380px] flex-col gap-[22px] border-r p-7">
          <div className="flex flex-col gap-2.5">
            <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
            <h1 className="font-heading text-28 text-fg m-0 font-bold">{lab.title}</h1>
            <p className="text-15 text-subtle m-0 leading-[1.6]">{lab.description}</p>
            {lab.passed && !live ? (
              <span className="text-14 text-green-light font-medium">{t("verified")}</span>
            ) : null}
          </div>
          {session?.simulated ? (
            <Card tone="warning" radius="md" className="text-14 text-warning-light px-4 py-3">
              {t("simulated")}
            </Card>
          ) : null}
          {tasks.length > 0 ? (
            <LabTasks
              tasks={tasks}
              run={run && run.sessionId === session?.id ? run : null}
              checking={session?.state === "checking"}
              answers={answers}
              onAnswer={(id, value) => setAnswers((all) => ({ ...all, [id]: value }))}
              answersOpen={Boolean(canCheck)}
            />
          ) : null}
          {session && tasks.length > 0 ? (
            <p className="text-13 text-subtle m-0 font-mono">
              {t("score", {
                points: session.points,
                max: session.maxPoints,
                pass: session.passPoints,
              })}
            </p>
          ) : null}
          <div className="mt-auto flex flex-wrap gap-2.5">
            {tasks.length > 0 && session && usable && session.state !== "passed" ? (
              <Button
                className="min-h-12 flex-1"
                loading={busy || session.state === "checking"}
                disabled={!canCheck}
                onClick={check}
              >
                {t("verify")}
              </Button>
            ) : null}
            {hintList.length > 0 ? (
              <Button
                variant="outline"
                className="min-h-12 px-[17px] font-medium"
                aria-expanded={hints}
                aria-controls="lab-hints"
                onClick={() => setHints((on) => !on)}
              >
                {t("hint")}
              </Button>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="text-14 text-danger m-0">
              {error}
            </p>
          ) : null}
          {hints ? (
            <Card
              tone="warning"
              radius="md"
              id="lab-hints"
              tabIndex={-1}
              className="text-14 text-warning-light flex flex-col gap-1.5 px-4 py-3.5 leading-[1.55]"
            >
              {hintList.map((hint) => (
                <span key={hint}>{hint}</span>
              ))}
            </Card>
          ) : null}
        </main>
        <section
          aria-label={t("workspace")}
          className="bg-code flex min-h-[640px] min-w-0 flex-[999_1_560px] flex-col"
        >
          <TerminalPanel
            className="flex-1"
            tabStyle="mono"
            label={t("tabs")}
            tabs={[
              { id: TERMINAL, label: "terminal" },
              ...files.map((file) => ({ id: file.name, label: file.name })),
            ]}
            activeTab={tab}
            onTabChange={setTab}
            bodyClassName="min-h-0"
          >
            <div hidden={tab !== TERMINAL} className="relative h-full">
              {!ready ? (
                <LabNotReady />
              ) : gate ? (
                <div className="flex h-full items-center justify-center p-6">
                  <div className="w-full max-w-[420px]">
                    <ConfirmEmail email={email} reason="lab" />
                  </div>
                </div>
              ) : session && usable ? (
                <LabTerminal key={session.id} sessionId={session.id} onState={setTerminal} />
              ) : (
                <LabStage
                  lab={lab}
                  session={session}
                  busy={busy}
                  back={back}
                  onStart={start}
                  onStop={stop}
                />
              )}
            </div>
            {files.map((file) => (
              <pre
                key={file.name}
                hidden={tab !== file.name}
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable code must be keyboard reachable
                tabIndex={0}
                className="text-14 text-body m-0 h-full overflow-auto p-6 font-mono leading-[1.75]"
              >
                {file.content}
              </pre>
            ))}
          </TerminalPanel>
          <div role="status" className="empty:hidden">
            {session && usable ? (
              <LabStatusCards
                lab={lab}
                session={session}
                run={run}
                seconds={seconds}
                busy={busy}
                back={back}
                onExtend={extend}
                onCheck={check}
                onStop={stop}
                onHints={showHints}
              />
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

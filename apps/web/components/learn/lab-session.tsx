"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Button,
  Card,
  LabConditions,
  LabReconnecting,
  LabStateCard,
  ProgressBar,
  TerminalStatus,
  dismissToast,
  toast,
  type LabConditionState,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useEffectEvent, type CSSProperties, type ReactNode } from "react";
import {
  EXTEND_MINUTES,
  PROVISIONING_STEPS,
  RETRIES,
  WARN_SECONDS,
  type useMockLabSession,
} from "@/lib/mock/lab-session";
import { routes } from "@/lib/routes";

type Session = ReturnType<typeof useMockLabSession>;

/** The header's connection indicator: "● klaster tayyor", or a pulsing "ulanmoqda…". */
export function SessionStatus({ session }: { session: Session }) {
  const t = useTranslations("lab");
  const className = "text-13 gap-2 font-mono";
  if (session.phase === "ended")
    return (
      <TerminalStatus dot="round" tone="danger" className={className}>
        {t("sessionEnded")}
      </TerminalStatus>
    );
  if (session.connection !== "open")
    return (
      <TerminalStatus dot="round" tone="warning" pulse className={className}>
        {t("connecting")}
      </TerminalStatus>
    );
  return (
    <TerminalStatus dot="round" className={`${className} text-green`}>
      {t("ready")}
    </TerminalStatus>
  );
}

/**
 * Over the terminal: the provisioning steps (a new environment), the ended session, or the
 * reconnecting layer. Nothing while the session runs.
 */
export function SessionOverlay({
  session,
  lab,
  onRestart,
}: {
  session: Session;
  lab: Schemas["LabContent"];
  onRestart: () => void;
}) {
  const t = useTranslations("lab.session");
  const marks = useTranslations("lab.session.marks");
  const labels = {
    done: marks("done"),
    running: marks("running"),
    todo: marks("todo"),
    failed: marks("failed"),
  };
  const { phase, progress } = session;

  if (phase === "provisioning") {
    const steps = t.raw("provisioning.steps") as string[];
    return (
      <Layer>
        <LabStateCard
          name={lab.slug}
          status={t("provisioning.status")}
          tone="blue"
          title={t("provisioning.title")}
          titleId="lab-provisioning"
        >
          <LabConditions
            labels={labels}
            items={steps.map((text, i) => ({
              text,
              state: i < progress ? "done" : i === progress ? "running" : "todo",
            }))}
          />
          <ProgressBar
            value={(progress / PROVISIONING_STEPS) * 100}
            label={t("provisioning.progress")}
          />
        </LabStateCard>
      </Layer>
    );
  }
  if (phase === "ended") {
    return (
      <Layer>
        <LabStateCard
          name={lab.slug}
          status={t("ended.status")}
          tone="muted"
          title={t("ended.title")}
          titleId="lab-ended"
          actions={
            <>
              <Button asChild variant="outline" size="compact" className="px-[19px]">
                <Link href={`${routes.learn}/${lab.courseSlug}`}>{t("ended.back")}</Link>
              </Button>
              <Button size="compact" className="px-[19px] font-semibold" onClick={onRestart}>
                {t("ended.restart")}
              </Button>
            </>
          }
        >
          <p className="text-14 text-muted m-0">
            {t(session.met.length && session.met.every(Boolean) ? "ended.textDone" : "ended.text")}
          </p>
        </LabStateCard>
      </Layer>
    );
  }
  if (session.connection === "reconnecting") {
    return (
      <LabReconnecting>{t("reconnecting", { n: session.attempt, total: RETRIES })}</LabReconnecting>
    );
  }
  return null;
}

/** Centres a state card over the terminal, which is dimmed (or gone, when the session ended). */
function Layer({ children }: { children: ReactNode }) {
  return (
    <div className="bg-code absolute inset-0 z-10 flex items-center justify-center p-6">
      <div className="w-full max-w-[360px]">{children}</div>
    </div>
  );
}

/**
 * Under the terminal: the time warning in the last five minutes (its pill pulses), and the
 * check: the conditions as they are checked, what failed (the card shakes once, gently), or the
 * design's "✓ Barcha tekshiruvlar oʻtdi".
 */
export function SessionCards({
  session,
  lab,
  onHint,
}: {
  session: Session;
  lab: Schemas["LabContent"];
  onHint: () => void;
}) {
  const t = useTranslations("lab");
  const marks = useTranslations("lab.session.marks");
  const labels = {
    done: marks("done"),
    running: marks("running"),
    todo: marks("todo"),
    failed: marks("failed"),
  };
  const { phase, progress, met, remaining } = session;
  const warning = remaining <= WARN_SECONDS && phase !== "ended" && phase !== "provisioning";
  const minutes = Math.ceil(remaining / 60);

  // Once per warning, and only while it lasts: extending the session or its end closes the
  // toast, and the next warning raises a new one.
  const announce = useEffectEvent(() =>
    toast({
      tone: "warning",
      title: t("session.warning.title"),
      description: t("session.warning.text"),
    }),
  );
  useEffect(() => {
    if (!warning) return;
    const id = announce();
    return () => dismissToast(id);
  }, [warning]);

  const conditions = lab.steps.map((step, i): { text: string; state: LabConditionState } => ({
    text: step.text,
    state:
      phase === "checking" && i >= progress
        ? i === progress
          ? "running"
          : "todo"
        : met[i]
          ? "done"
          : "failed",
  }));

  return (
    <div className="mx-6 mb-6 flex flex-col gap-3 empty:hidden">
      {warning ? (
        <LabStateCard
          name={lab.slug}
          status={
            <span className="motion-pulse inline-block">
              {t("session.warning.status", { n: minutes })}
            </span>
          }
          tone="warning"
          title={t("session.warning.title")}
          titleId="lab-warning"
          actions={
            <Button size="compact" className="px-[19px] font-semibold" onClick={session.extend}>
              {t("session.warning.extend", { n: EXTEND_MINUTES })}
            </Button>
          }
        >
          <p className="text-14 text-warning-pale m-0">{t("session.warning.text")}</p>
          <ProgressBar
            value={(remaining / WARN_SECONDS) * 100}
            fill="warning"
            label={t("session.warning.left")}
          />
        </LabStateCard>
      ) : null}
      {phase === "checking" ? (
        <LabStateCard
          key="checking"
          name={lab.slug}
          status={t("session.checking.status")}
          tone="blue"
          title={t("session.checking.title")}
          titleId="lab-checking"
        >
          <LabConditions labels={labels} items={conditions} />
        </LabStateCard>
      ) : null}
      {phase === "failed" ? (
        <LabStateCard
          key="failed"
          name={lab.slug}
          status={t("session.failed.status")}
          tone="danger"
          title={t("session.failed.title", {
            met: met.filter(Boolean).length,
            total: met.length,
          })}
          titleId="lab-failed"
          entrance="shake"
          style={{ "--ks-shake": "4px" } as CSSProperties}
          actions={
            <>
              <Button variant="outline" size="compact" className="px-[19px]" onClick={onHint}>
                {t("session.failed.hints")}
              </Button>
              <Button size="compact" className="px-[19px] font-semibold" onClick={session.check}>
                {t("session.failed.recheck")}
              </Button>
            </>
          }
        >
          <LabConditions labels={labels} items={conditions} />
          <p className="bg-code text-13 text-subtle rounded-input m-0 px-3 py-2.5">
            {t("session.failed.hint", { text: lab.hint })}
          </p>
        </LabStateCard>
      ) : null}
      {phase === "passed" ? (
        <Card
          tone="success"
          radius="md"
          className="motion-up flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]"
        >
          <span className="text-15 text-green-pale font-medium">{t("passed")}</span>
          <Button asChild variant="success" size="sm" shape="rounded" className="px-[17px]">
            <Link href={`${routes.learn}/${lab.courseSlug}`}>{t("backToCourse")}</Link>
          </Button>
        </Card>
      ) : null}
    </div>
  );
}

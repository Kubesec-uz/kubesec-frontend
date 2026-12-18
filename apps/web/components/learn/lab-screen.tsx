"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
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
  EmptyState,
  FocusHeader,
  LogoMark,
  TerminalPanel,
} from "@kubesec/ui";
import { createMockShellSocket, XtermTerminal } from "@kubesec/ui/terminal";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { FormError } from "@/components/form-error";
import { completeLesson } from "@/lib/actions/learning";
import { useMockLabSession } from "@/lib/mock/lab-session";
import type { MockShell } from "@/lib/mock/shell";
import { routes } from "@/lib/routes";
import { SessionCards, SessionOverlay, SessionStatus } from "./lab-session";

const TERMINAL = "terminal";

/**
 * Lab.dc.html: task on the left, files and the terminal on the right. The terminal needs the lab
 * orchestrator, so it only appears with the sample shell (lib/mocks.ts). "Bajardim" reports the lab
 * as done; it counts after the lab checker has confirmed it.
 *
 * With the sample shell the screen also plays a session as the LabStates board draws it
 * (lib/mock/lab-session.ts): "Tekshirish", as in the design, checks the steps whose commands ran
 * (and reports the lab when they all did), "Qayta boshlash" prepares a new environment, and the
 * last five minutes warn.
 */
export function LabScreen({
  lab,
  state,
  shell,
  seconds = 45 * 60,
}: {
  lab: Schemas["LabContent"];
  /** `pending`: reported, not checked yet. */
  state: "open" | "pending" | "done";
  shell?: MockShell;
  /** The sample session's time left (mocks only; `?labSeconds=` shortens it). */
  seconds?: number;
}) {
  const t = useTranslations("lab");
  const tc = useTranslations("common");
  const [hint, setHint] = useState(false);
  const [session, setSession] = useState(0);
  const [tab, setTab] = useState(shell ? TERMINAL : (lab.files[0]?.name ?? TERMINAL));
  const [result, report, pending] = useActionState(
    completeLesson.bind(null, lab.courseSlug, lab.lessonId),
    null as ActionResult | null,
  );

  const commands = useMemo(() => lab.steps.map((step) => step.command), [lab.steps]);
  const mock = useMockLabSession({
    enabled: Boolean(shell),
    commands,
    passed: state !== "open",
    seconds,
    onPassed: () => startTransition(() => report()),
  });
  const busy = mock.phase === "provisioning" || mock.phase === "checking";

  const restart = () => {
    setHint(false);
    setTab(TERMINAL);
    setSession((n) => n + 1);
    mock.restart();
  };
  const showHint = () => {
    setHint(true);
    // After the hint card has rendered.
    requestAnimationFrame(() => document.getElementById("lab-hint")?.focus());
  };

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
              items={[
                { label: lab.courseCode, href: `${routes.learn}/${lab.courseSlug}` },
                { label: lab.name },
              ]}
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
          shell ? (
            <>
              <SessionStatus session={mock} />
              <Button variant="outline" size="compact" className="min-h-11" onClick={restart}>
                {t("restart")}
              </Button>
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
                    <Button asChild variant="danger-solid" size="md" shape="rounded">
                      <Link href={routes.learn}>{t("confirmStop")}</Link>
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <Button asChild variant="outline" size="compact" className="min-h-11">
              <Link href={`${routes.learn}/${lab.courseSlug}`}>{t("exit")}</Link>
            </Button>
          )
        }
      />
      <div className="flex min-h-0 flex-1 flex-wrap">
        <main className="border-line box-content flex max-w-[520px] min-w-0 flex-[1_1_380px] flex-col gap-[22px] border-r p-7">
          <div className="flex flex-col gap-2.5">
            <span className="text-13 text-accent font-mono">{t("eyebrow")}</span>
            <h1 className="font-heading text-28 text-fg m-0 font-bold">{lab.title}</h1>
            <p className="text-15 text-subtle m-0 leading-[1.6]">{lab.description}</p>
          </div>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {lab.steps.map((step, i) => (
              <li
                key={step.command}
                className="border-line bg-card flex gap-3.5 rounded-md border p-4"
              >
                <span
                  aria-hidden="true"
                  className="border-accent text-13 text-accent flex size-[26px] shrink-0 items-center justify-center rounded-full border font-mono font-semibold"
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-2">
                  <span className="text-15 text-body-alt leading-[1.5]">{step.text}</span>
                  <code
                    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable code must be keyboard reachable
                    tabIndex={0}
                    className="bg-base text-accent-hover overflow-x-auto rounded-sm px-2.5 py-2 font-mono text-[12.5px] whitespace-pre"
                  >
                    {step.command}
                  </code>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-auto flex flex-wrap gap-2.5">
            {shell && mock.phase !== "passed" ? (
              <Button
                className="min-h-12 flex-1"
                loading={mock.phase === "checking" || pending}
                disabled={busy || mock.phase === "ended"}
                onClick={mock.check}
              >
                {t("verify")}
              </Button>
            ) : null}
            {!shell && state === "open" ? (
              <form action={report} className="flex flex-1">
                <Button type="submit" className="min-h-12 flex-1" loading={pending}>
                  {t("report")}
                </Button>
              </form>
            ) : null}
            <Button
              variant="outline"
              className="min-h-12 px-[17px] font-medium"
              aria-expanded={hint}
              aria-controls="lab-hint"
              onClick={() => setHint((on) => !on)}
            >
              {t("hint")}
            </Button>
          </div>
          <FormError result={result} />
          {hint ? (
            <Card
              tone="warning"
              radius="md"
              id="lab-hint"
              tabIndex={-1}
              className="text-14 text-warning-light px-4 py-3.5 leading-[1.55]"
            >
              {lab.hint}
            </Card>
          ) : null}
        </main>
        {/* 640px fits the whole opening transcript at 390px, where xterm hard-wraps it to ~21 rows. */}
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
              ...lab.files.map((file) => ({ id: file.name, label: file.name })),
            ]}
            activeTab={tab}
            onTabChange={setTab}
            bodyClassName="min-h-0"
          >
            {/* xterm sizes itself to its box: keep the box out of the layout so it cannot grow it. */}
            <div hidden={tab !== TERMINAL} className="relative h-full">
              {shell ? (
                <>
                  {mock.phase === "ended" || mock.phase === "provisioning" ? null : (
                    <div className="absolute inset-2">
                      <XtermTerminal
                        key={session}
                        label={t("terminal")}
                        lineHeight={1.4}
                        connect={() =>
                          createMockShellSocket({
                            ...shell,
                            // A new environment starts with an empty shell.
                            history: mock.environment === 0 ? shell.history : [],
                            onCommand: mock.onCommand,
                          })
                        }
                      />
                    </div>
                  )}
                  <SessionOverlay session={mock} lab={lab} onRestart={restart} />
                </>
              ) : (
                <EmptyState
                  title={t("noTerminal")}
                  description={t("noTerminalText")}
                  className="m-6"
                />
              )}
            </div>
            {lab.files.map((file) => (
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
            {shell ? <SessionCards session={mock} lab={lab} onHint={showHint} /> : null}
            {!shell && state !== "open" ? (
              <Card
                tone="success"
                radius="md"
                className="mx-6 mb-6 flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]"
              >
                <span className="text-15 text-green-pale font-medium">
                  {t(state === "done" ? "done" : "reported")}
                </span>
                <Button asChild variant="success" size="sm" shape="rounded" className="px-[17px]">
                  <Link href={`${routes.learn}/${lab.courseSlug}`}>{t("backToCourse")}</Link>
                </Button>
              </Card>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

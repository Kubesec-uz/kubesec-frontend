"use client";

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
} from "@kubesec/ui";
import { createMockShellSocket, XtermTerminal } from "@kubesec/ui/terminal";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import type { Lab } from "@/lib/mock/lab";
import { routes } from "@/lib/navigation";

/**
 * Lab.dc.html: task on the left, terminal on the right (mock socket until the lab backend
 * exists). "Tekshirish" marks the lab passed (mock), "Qayta boshlash" resets the task and opens
 * a fresh shell, "Labni to'xtatish" asks first and returns to the dashboard.
 */
export function LabScreen({ lab }: { lab: Lab }) {
  const t = useTranslations("lab");
  const tc = useTranslations("common");
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(false);
  const [session, setSession] = useState(0);
  const [tab, setTab] = useState("terminal");

  const restart = () => {
    setDone(false);
    setHint(false);
    setTab("terminal");
    setSession((n) => n + 1);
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
                { label: lab.courseCode, href: `${routes.courses}/${lab.course}` },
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
          <>
            <TerminalStatus dot="round" className="text-13 text-green gap-2 font-mono">
              {t("ready")}
            </TerminalStatus>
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
              <DialogContent>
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
            <Button className="min-h-12 flex-1" onClick={() => setDone(true)}>
              {t("verify")}
            </Button>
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
          {hint ? (
            <Card
              tone="warning"
              radius="md"
              id="lab-hint"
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
              { id: "terminal", label: "terminal" },
              { id: "file", label: lab.file.name },
            ]}
            activeTab={tab}
            onTabChange={setTab}
            bodyClassName="min-h-0"
          >
            {/* xterm sizes itself to its box: keep the box out of the layout so it cannot grow it. */}
            <div hidden={tab !== "terminal"} className="relative h-full">
              <div className="absolute inset-2">
                <XtermTerminal
                  key={session}
                  label={t("terminal")}
                  lineHeight={1.4}
                  connect={() =>
                    createMockShellSocket({
                      prompt: lab.shell.prompt,
                      commands: lab.shell.commands,
                      history: lab.shell.history,
                    })
                  }
                />
              </div>
            </div>
            <pre
              hidden={tab !== "file"}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable code must be keyboard reachable
              tabIndex={0}
              className="text-14 text-body m-0 h-full overflow-auto p-6 font-mono leading-[1.75]"
            >
              {lab.file.content}
            </pre>
          </TerminalPanel>
          <div role="status" className="empty:hidden">
            {done ? (
              <Card
                tone="success"
                radius="md"
                className="mx-6 mb-6 flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]"
              >
                <span className="text-15 text-green-pale font-medium">{t("passed")}</span>
                <Button asChild variant="success" size="sm" shape="rounded" className="px-[17px]">
                  <Link href={routes.courses}>{t("nextLab")}</Link>
                </Button>
              </Card>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

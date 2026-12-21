"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  OtpInput,
  QuizOption,
  QuizOptions,
  StepProgress,
  TerminalPanel,
  TerminalStatus,
  type StepState,
} from "@kubesec/ui";
import { createMockShellSocket, XtermTerminal } from "@kubesec/ui/terminal";
import { useState } from "react";
import { homeQuiz, labShell, stopDialog } from "@/lib/mock/showcase";

export function OtpDemo({ digitLabel }: { digitLabel: string }) {
  const [code, setCode] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <OtpInput value={code} onChange={setCode} digitLabel={digitLabel} name="code" />
      <output className="text-12 text-subtle font-mono" aria-live="polite">
        {code || "—"}
      </output>
    </div>
  );
}

/** Home demo question: picking an option colours it green (right) or red (wrong). */
export function QuizDemo({ progressLabel }: { progressLabel: string }) {
  const [answer, setAnswer] = useState<string>();
  const steps: StepState[] = homeQuiz.steps;
  return (
    <div className="flex max-w-[420px] flex-col gap-3.5">
      <StepProgress steps={steps} doneColor="accent" label={progressLabel} />
      <span className="text-12 text-subtle font-mono">{homeQuiz.counter}</span>
      <p id="quiz-q" className="text-15 text-fg m-0 font-medium">
        {homeQuiz.question}
      </p>
      <QuizOptions value={answer} onValueChange={setAnswer} aria-labelledby="quiz-q">
        {homeQuiz.options.map((o) => (
          <QuizOption
            key={o}
            value={o}
            size="sm"
            result={answer === undefined ? "none" : o === homeQuiz.correct ? "correct" : "wrong"}
          >
            {o}
          </QuizOption>
        ))}
      </QuizOptions>
    </div>
  );
}

/** Live xterm.js terminal on the mock socket, inside the lab-style panel with a stop dialog. */
export function LiveTerminal({ label, addTabLabel }: { label: string; addTabLabel: string }) {
  const [tabs, setTabs] = useState([{ id: "t1", label: "Terminal 1" }]);
  const [active, setActive] = useState("t1");
  return (
    <TerminalPanel
      className="rounded-card border-line-strong h-[340px] overflow-hidden border"
      tabs={tabs}
      label={label}
      activeTab={active}
      onTabChange={setActive}
      addTabLabel={addTabLabel}
      onAddTab={() => {
        const id = `t${tabs.length + 1}`;
        setTabs([...tabs, { id, label: `Terminal ${tabs.length + 1}` }]);
        setActive(id);
      }}
      status={
        <Dialog>
          <DialogTrigger asChild>
            <button type="button" className="touch-target text-13">
              <TerminalStatus tone="danger" dot="square" live={false}>
                {labShell.stopLabel}
              </TerminalStatus>
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>{stopDialog.title}</DialogTitle>
            <DialogDescription>{stopDialog.description}</DialogDescription>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="md">
                  {stopDialog.cancel}
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="danger-solid" size="md">
                  {stopDialog.confirm}
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
      bodyClassName="min-h-0"
    >
      {tabs.map((t) => (
        <div key={t.id} hidden={t.id !== active} className="h-full">
          <XtermTerminal
            label={`${label} — ${t.label}`}
            connect={() =>
              createMockShellSocket({ prompt: labShell.prompt, commands: labShell.commands })
            }
          />
        </div>
      ))}
    </TerminalPanel>
  );
}

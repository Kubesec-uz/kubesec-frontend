"use client";

import {
  Button,
  Card,
  cn,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  FocusHeader,
  FocusTitle,
  QuizOption,
  QuizOptions,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TerminalPanel,
  TerminalStatus,
} from "@kubesec/ui";
import { createMockShellSocket, XtermTerminal } from "@kubesec/ui/terminal";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Exam } from "@/lib/mock/exam";
import { routes } from "@/lib/navigation";

/**
 * Exam.dc.html: the question on the left, terminals on the right (mock socket until the exam
 * backend exists). "Javobni tasdiqlash" records the choice and moves to the next unanswered
 * question; "Yakunlash" asks first, then opens the result page.
 */
export function ExamScreen({ exam }: { exam: Exam }) {
  const t = useTranslations("exam");
  const tc = useTranslations("common");
  const [current, setCurrent] = useState(exam.current);
  const [answers, setAnswers] = useState<Record<number, number>>(exam.answers);
  const [choice, setChoice] = useState<string>("");
  const [terminals, setTerminals] = useState([1]);
  const [terminal, setTerminal] = useState("1");
  const options = useRef<HTMLDivElement>(null);

  const total = exam.questions.length;
  const question = exam.questions[current]!;

  const go = (index: number) => {
    setCurrent(index);
    setChoice(answers[index] === undefined ? "" : String(answers[index]));
  };

  const confirm = () => {
    if (choice === "") {
      // Nothing picked yet: take the learner to the choices instead of doing nothing.
      options.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
      return;
    }
    const next = { ...answers, [current]: Number(choice) };
    setAnswers(next);
    const after = [...Array(total).keys()].find((i) => i > current && next[i] === undefined);
    if (after !== undefined) go(after);
  };

  const addTerminal = () => {
    const n = Math.max(...terminals) + 1;
    setTerminals([...terminals, n]);
    setTerminal(String(n));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <FocusHeader
        start={<FocusTitle href={routes.learn} linkLabel={tc("cabinet")} title={exam.title} />}
        end={
          <>
            <span
              role="timer"
              aria-label={t("timeLeft")}
              className="rounded-pill border-line-warning bg-warning-soft text-14 text-warning border px-3.5 py-[9px] font-mono font-semibold"
            >
              <span aria-hidden="true">⏱ </span>
              {exam.timeLeft}
            </span>
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="danger-outline"
                  size="compact"
                  className="touch-target text-13 gap-0 font-semibold"
                >
                  {/* The design writes "■ Yakunlash" as one text run. */}
                  <span aria-hidden="true" className="whitespace-pre">
                    ■{" "}
                  </span>
                  {t("finish")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>{t("finishTitle")}</DialogTitle>
                <DialogDescription>{t("finishText")}</DialogDescription>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" size="md">
                      {t("cancel")}
                    </Button>
                  </DialogClose>
                  <Button asChild variant="danger-solid" size="md" shape="rounded">
                    <Link href={`${routes.learn}/${exam.course}/exam/result`}>
                      {t("confirmFinish")}
                    </Link>
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        }
      />
      <div className="flex flex-1 flex-wrap">
        <main className="border-line flex max-w-[560px] min-w-0 flex-[1_1_440px] flex-col border-r">
          <Tabs defaultValue="question" variant="section" size="sm">
            <TabsList aria-label={t("panes")} className="gap-[18px] px-[22px] py-3">
              {(["question", "hint"] as const).map((pane) => (
                <TabsTrigger
                  key={pane}
                  value={pane}
                  className="touch-target text-14 min-h-0 px-0 pb-1 font-normal data-[state=active]:font-semibold"
                >
                  {t(pane)}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="question" className="flex flex-col gap-[18px] px-[22px] py-6">
              <div aria-hidden="true" className="flex gap-[5px]">
                {exam.questions.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "rounded-pill h-1 flex-1",
                      i === current
                        ? "bg-accent"
                        : answers[i] !== undefined
                          ? "bg-green-light"
                          : "bg-line-strong",
                    )}
                  />
                ))}
              </div>
              <div className="text-13 flex items-center justify-between">
                <button
                  type="button"
                  disabled={current === 0}
                  onClick={() => go(current - 1)}
                  className="touch-target text-subtle hover:text-fg disabled:opacity-50"
                >
                  <span aria-hidden="true">‹ </span>
                  {t("previous")}
                </button>
                <span className="text-accent">
                  <span className="sr-only">{t("question")} </span>
                  {t("counter", { n: current + 1, total })}
                </span>
                <button
                  type="button"
                  disabled={current === total - 1}
                  onClick={() => go(current + 1)}
                  className="touch-target text-accent hover:text-accent-hover disabled:opacity-50"
                >
                  {t("next")}
                  <span aria-hidden="true"> ›</span>
                </button>
              </div>
              <h2
                id="exam-question"
                className="font-body text-18 text-fg m-0 leading-[1.5] font-semibold"
              >
                {question.text}
              </h2>
              <QuizOptions
                ref={options}
                key={current}
                aria-labelledby="exam-question"
                value={choice}
                onValueChange={setChoice}
                className="gap-[18px]"
              >
                {question.options.map((option, i) => (
                  <QuizOption key={i} value={String(i)}>
                    {option}
                  </QuizOption>
                ))}
              </QuizOptions>
              <Button className="min-h-12" onClick={confirm}>
                {t("confirm")}
              </Button>
            </TabsContent>
            <TabsContent value="hint" className="px-[22px] py-6">
              <Card
                tone="warning"
                radius="md"
                className="text-14 text-warning-light px-4 py-3.5 leading-[1.55]"
              >
                {question.hint}
              </Card>
            </TabsContent>
          </Tabs>
        </main>
        <section
          aria-label={t("workspace")}
          className="bg-code flex min-h-[480px] min-w-0 flex-[999_1_560px] flex-col"
        >
          <TerminalPanel
            className="flex-1"
            label={t("terminals")}
            tabs={terminals.map((n) => ({ id: String(n), label: t("terminalTab", { n }) }))}
            activeTab={terminal}
            onTabChange={setTerminal}
            onAddTab={addTerminal}
            addTabLabel={t("addTerminal")}
            status={<TerminalStatus className="text-13">{t("ready")}</TerminalStatus>}
            bodyClassName="relative min-h-0"
          >
            {/* xterm sizes itself to its box: keep the box out of the layout so it cannot grow it. */}
            {terminals.map((n) => (
              <div key={n} hidden={String(n) !== terminal} className="absolute inset-1">
                <XtermTerminal
                  label={t("terminalTab", { n })}
                  lineHeight={1.4}
                  connect={() =>
                    createMockShellSocket({
                      prompt: exam.shell.prompt,
                      commands: exam.shell.commands,
                      // Only the first terminal opens on the design's transcript.
                      history: n === 1 ? exam.shell.history : [],
                    })
                  }
                />
              </div>
            ))}
          </TerminalPanel>
        </section>
      </div>
    </div>
  );
}

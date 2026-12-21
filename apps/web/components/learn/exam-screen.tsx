"use client";

import { formatClock } from "@kubesec/api-client/format";
import type { ActionResult } from "@kubesec/api-client/result";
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
  EmptyState,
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
import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { FormError } from "@/components/form-error";
import { answerQuestion, finishExam, type OpenAttempt } from "@/lib/actions/learning";
import { contentLang } from "@/lib/content-lang";
import type { MockShell } from "@/lib/mock/shell";
import { routes } from "@/lib/routes";

/** The timer pulses in the last five minutes, as the lab's does. */
const WARN_SECONDS = 5 * 60;

/** Seconds until the end, counted from when the server answered. */
function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(
      () => setLeft(Math.max(0, seconds - Math.floor((performance.now() - start) / 1000))),
      500,
    );
    return () => clearInterval(timer);
  }, [seconds]);
  return left;
}

/**
 * Exam.dc.html: the question on the left, terminals on the right (only with the sample shell,
 * lib/mocks.ts). "Javobni tasdiqlash" saves the choice on the server and moves to the next
 * unanswered question; "Yakunlash" asks first, then submits. When the time is over the attempt is
 * submitted by itself.
 */
export function ExamScreen({
  course,
  title,
  open: { attempt, secondsLeft },
  shell,
}: {
  /** Course slug. */
  course: string;
  title: string;
  open: OpenAttempt;
  shell?: MockShell;
}) {
  const t = useTranslations("exam");
  const tc = useTranslations("common");
  const lang = contentLang(attempt);
  const { questions } = attempt;
  const total = questions.length;
  // Question id → chosen option id, as saved on the server.
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(attempt.answers.map((answer) => [answer.questionId, answer.optionId])),
  );
  const [current, setCurrent] = useState(() =>
    Math.max(
      0,
      questions.findIndex((item) => !attempt.answers.some((a) => a.questionId === item.id)),
    ),
  );
  const [choice, setChoice] = useState(answers[questions[current]?.id ?? ""] ?? "");
  // Where the question on screen came from: 1 after a later one was chosen, -1 after an earlier
  // one, 0 for the first (it appears with the page and does not move).
  const [came, setCame] = useState<-1 | 0 | 1>(0);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [terminals, setTerminals] = useState([1]);
  const [terminal, setTerminal] = useState("1");
  const options = useRef<HTMLDivElement>(null);
  const left = useCountdown(secondsLeft);
  const question = questions[current];
  const unconfirmed = questions.filter((item) => !answers[item.id]).length;

  const go = (index: number) => {
    setCame(index > current ? 1 : -1);
    setCurrent(index);
    setChoice(answers[questions[index]?.id ?? ""] ?? "");
    setResult(null);
  };

  const confirm = () => {
    if (!question) return;
    if (choice === "") {
      // Nothing picked yet: take the learner to the choices instead of doing nothing.
      options.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
      return;
    }
    startTransition(async () => {
      const saved = await answerQuestion(attempt.id, question.id, choice);
      startTransition(() => {
        setResult(saved);
        if (!saved.ok) return;
        const next = { ...answers, [question.id]: choice };
        setAnswers(next);
        const after = questions.findIndex((item, i) => i > current && !next[item.id]);
        if (after < 0) return;
        setCame(1);
        setCurrent(after);
        setChoice("");
      });
    });
  };

  const finish = () =>
    startTransition(async () => {
      const failed = await finishExam(course, attempt.id);
      startTransition(() => setResult(failed));
    });

  const submitted = useRef(false);
  const timeIsUp = left === 0;
  const hurry = !timeIsUp && left <= WARN_SECONDS;
  useEffect(() => {
    if (!timeIsUp || submitted.current) return;
    submitted.current = true;
    finish();
  });

  const addTerminal = () => {
    const n = Math.max(...terminals) + 1;
    setTerminals([...terminals, n]);
    setTerminal(String(n));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <FocusHeader
        start={
          <FocusTitle
            href={routes.learn}
            linkLabel={tc("cabinet")}
            title={<span lang={lang}>{title}</span>}
          />
        }
        end={
          <>
            <span
              role="timer"
              aria-label={t("timeLeft")}
              className={cn(
                "rounded-pill border-line-warning bg-warning-soft text-14 text-warning border px-3.5 py-[9px] font-mono font-semibold",
                hurry && "motion-pulse",
              )}
            >
              <span aria-hidden="true">⏱ </span>
              {formatClock(left)}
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
              <DialogContent dismissible={false}>
                <DialogTitle>{t("finishTitle")}</DialogTitle>
                <DialogDescription>{t("finishText")}</DialogDescription>
                {unconfirmed > 0 ? (
                  <p className="text-14 text-warning m-0">{t("unconfirmed", { n: unconfirmed })}</p>
                ) : null}
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" size="md">
                      {t("cancel")}
                    </Button>
                  </DialogClose>
                  <Button
                    type="button"
                    variant="danger-solid"
                    size="md"
                    shape="rounded"
                    loading={pending}
                    onClick={finish}
                  >
                    {t("confirmFinish")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        }
      />
      <div className="flex flex-1 flex-wrap">
        <main className="border-line flex max-w-[560px] min-w-0 flex-[1_1_440px] flex-col border-r">
          {/* Back from the hint, the question is just shown again: it did not change. */}
          <Tabs
            defaultValue="question"
            variant="section"
            size="sm"
            onValueChange={() => setCame(0)}
          >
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
                {questions.map((item, i) => (
                  <span
                    key={item.id}
                    className={cn(
                      "rounded-pill h-1 flex-1",
                      i === current
                        ? "bg-accent"
                        : answers[item.id]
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
              {/* The question and its choices slide in from the side they came from. */}
              <div
                key={current}
                className={cn("flex flex-col gap-[18px]", came !== 0 && "motion-shift")}
                style={{ "--ks-shift": `${came * 16}px` } as CSSProperties}
              >
                <h2
                  id="exam-question"
                  lang={lang}
                  className="font-body text-18 text-fg m-0 leading-[1.5] font-semibold"
                >
                  {question?.text}
                </h2>
                <QuizOptions
                  ref={options}
                  aria-labelledby="exam-question"
                  value={choice}
                  onValueChange={setChoice}
                  className="gap-[18px]"
                >
                  {question?.options.map((option) => (
                    <QuizOption key={option.id} lang={lang} value={option.id}>
                      {option.text}
                    </QuizOption>
                  ))}
                </QuizOptions>
              </div>
              <FormError result={result} />
              <Button className="min-h-12" onClick={confirm} disabled={timeIsUp} loading={pending}>
                {t("confirm")}
              </Button>
            </TabsContent>
            <TabsContent value="hint" className="px-[22px] py-6">
              <Card
                tone="warning"
                radius="md"
                className="text-14 text-warning-light px-4 py-3.5 leading-[1.55]"
              >
                {question?.hint ? <span lang={lang}>{question.hint}</span> : t("noHint")}
              </Card>
            </TabsContent>
          </Tabs>
        </main>
        <section
          aria-label={t("workspace")}
          className="bg-code flex min-h-[480px] min-w-0 flex-[999_1_560px] flex-col"
        >
          {shell ? (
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
                      // Only the first terminal opens on the design's transcript.
                      createMockShellSocket(n === 1 ? shell : { ...shell, history: [] })
                    }
                  />
                </div>
              ))}
            </TerminalPanel>
          ) : (
            <EmptyState title={t("noTerminal")} description={t("noTerminalText")} className="m-6" />
          )}
        </section>
      </div>
    </div>
  );
}

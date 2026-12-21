"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, Card, QuizOption, QuizOptions } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { kubeTotal, submitQuiz } from "@/lib/actions/learning";
import { contentLang } from "@/lib/content-lang";
import { PointsEarned } from "./points-earned";

/**
 * A quiz lesson. Not designed as a screen; built from the exam's question parts. Only the answers
 * are sent: the server grades them and says which were right.
 */
export function QuizLesson({ courseSlug, quiz }: { courseSlug: string; quiz: Schemas["Quiz"] }) {
  const t = useTranslations("quiz");
  const lang = contentLang(quiz);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ActionResult<Schemas["QuizResult"]> | null>(null);
  // The KUBE total before the answers went: a pass shows what it really earned.
  const [before, setBefore] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const graded = result?.ok ? result.data : null;
  const complete = quiz.questions.every((question) => answers[question.id]);

  const send = () =>
    startTransition(async () => {
      const sent = Object.entries(answers).map(([questionId, optionId]) => ({
        questionId,
        optionId,
      }));
      const total = await kubeTotal();
      const answer = await submitQuiz(courseSlug, quiz.lessonId, sent);
      startTransition(() => {
        setBefore(total);
        setResult(answer);
      });
    });

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <p className="text-14 text-muted m-0 flex flex-wrap gap-x-5 gap-y-1">
        <span>{t("passMark", { value: quiz.passMark })}</span>
        <span>{t("attempts", { n: quiz.attempts })}</span>
        {quiz.bestScore == null ? null : <span>{t("best", { value: quiz.bestScore })}</span>}
      </p>
      <ol className="m-0 flex list-none flex-col gap-5 p-0">
        {quiz.questions.map((question, i) => {
          const review = graded?.review.find((item) => item.questionId === question.id);
          const heading = `quiz-${question.id}`;
          return (
            <li key={question.id}>
              <Card radius="xl" className="flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-13 text-accent">{t("question", { n: i + 1 })}</span>
                    <h2
                      id={heading}
                      lang={lang}
                      className="font-body text-18 text-fg m-0 leading-[1.5] font-semibold"
                    >
                      {question.text}
                    </h2>
                  </div>
                  {review ? (
                    <Badge tone={review.correct ? "green" : "danger"} variant="soft" size="md">
                      {t(review.correct ? "correct" : "wrong")}
                    </Badge>
                  ) : null}
                </div>
                <QuizOptions
                  aria-labelledby={heading}
                  value={answers[question.id] ?? ""}
                  onValueChange={(value) => setAnswers({ ...answers, [question.id]: value })}
                  disabled={graded !== null || pending}
                >
                  {question.options.map((option) => (
                    <QuizOption
                      key={option.id}
                      lang={lang}
                      value={option.id}
                      result={review ? (review.correct ? "correct" : "wrong") : undefined}
                    >
                      {option.text}
                    </QuizOption>
                  ))}
                </QuizOptions>
                {question.hint ? (
                  <p className="text-14 text-subtle m-0">
                    {t.rich("hint", {
                      text: question.hint,
                      content: (chunks) => <span lang={lang}>{chunks}</span>,
                    })}
                  </p>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ol>
      <div role="status" className="flex flex-col items-start gap-3">
        {graded ? (
          <>
            <p
              className={`text-16 m-0 font-semibold ${graded.passed ? "text-green-light" : "text-warning"}`}
            >
              {graded.passed
                ? t("passed", { score: graded.score })
                : t("failed", { score: graded.score, passMark: graded.passMark })}
            </p>
            {graded.passed && before !== null ? <PointsEarned before={before} /> : null}
            {graded.passed ? null : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                }}
              >
                {t("retry")}
              </Button>
            )}
          </>
        ) : (
          <>
            <FormError result={result} />
            {complete ? null : <p className="text-14 text-subtle m-0">{t("answerAll")}</p>}
            <Button type="button" disabled={!complete} loading={pending} onClick={send}>
              {t("submit")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Card, StatTile } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, type ReactNode } from "react";
import { ExamScreen } from "@/components/learn/exam-screen";
import { FormError } from "@/components/form-error";
import { openExam, type OpenAttempt } from "@/lib/actions/learning";
import { contentLang } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import type { MockShell } from "@/lib/mock/shell";

/**
 * The exam's rules with the start button, then the exam itself. Not designed; built from the
 * result page's parts. The time starts with the attempt, so opening the page must not make one.
 */
export function ExamEntry({
  exam,
  header,
  shell,
}: {
  exam: Schemas["ExamInfo"];
  header: ReactNode;
  shell?: MockShell;
}) {
  const t = useTranslations("exam");
  const f = useFormat();
  const [result, start, pending] = useActionState(
    openExam.bind(null, exam.id),
    null as ActionResult<OpenAttempt> | null,
  );
  if (result?.ok) {
    return (
      <ExamScreen course={exam.courseSlug} title={exam.title} open={result.data} shell={shell} />
    );
  }

  const used = exam.attemptsUsed;
  const open = Boolean(exam.openAttemptId);
  const exhausted = !open && exam.attemptsAllowed != null && used >= exam.attemptsAllowed;
  const facts = [
    { key: "questions", value: exam.questionCount },
    { key: "time", value: t("intro.minutes", { n: Math.round(exam.timeLimitSeconds / 60) }) },
    { key: "passMark", value: f.percent(exam.passMark) },
    { key: "attempts", value: `${used} / ${exam.attemptsAllowed ?? t("intro.unlimited")}` },
  ] as const;

  return (
    <>
      <div className="bg-app-hero">
        {header}
        <section
          aria-labelledby="exam-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1
            id="exam-title"
            lang={contentLang(exam)}
            className="font-heading text-32 text-fg m-0 font-bold"
          >
            {exam.title}
          </h1>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
          {facts.map(({ key, value }) => (
            <StatTile key={key} label={t(`intro.${key}`)} value={value} className="p-5" />
          ))}
        </div>
        <Card radius="large" className="flex flex-col items-start gap-4 p-8">
          <h2 className="font-heading text-28 text-fg m-0 font-bold">{t("intro.title")}</h2>
          <p className="text-16 text-muted m-0 max-w-[640px] leading-[1.6]">{t("intro.text")}</p>
          {exam.passed ? (
            <p className="text-15 text-green-light m-0 font-semibold">{t("intro.passed")}</p>
          ) : null}
          {exhausted ? (
            <p className="text-15 text-warning m-0">{t("intro.noAttempts")}</p>
          ) : (
            <form action={start}>
              <Button type="submit" size="lg" loading={pending}>
                {t(open ? "intro.resume" : "intro.start")}
              </Button>
            </form>
          )}
          <FormError result={result} />
        </Card>
      </main>
    </>
  );
}

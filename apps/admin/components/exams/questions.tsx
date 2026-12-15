"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ActionForm } from "@/components/forms/action-form";
import { ConfirmDialog } from "@/components/forms/ask-dialog";
import { RowMenu } from "@/components/forms/row-menu";
import { Panel } from "@/components/panel";
import { QuestionFields } from "@/components/questions/question-fields";
import { addQuestion, deleteQuestion, orderQuestions, updateQuestion } from "@/lib/actions/exams";
import { outlineButton } from "@/lib/buttons";
import { swap, type Step } from "@/lib/outline";
import { emptyQuestion, fromDraft, toDraft } from "@/lib/question";

/** The question panels of AdminExams.dc.html, one per question. Each is saved by itself. */
export function Questions({ exam }: { exam: Schemas["AdminExamDetail"] }) {
  const t = useTranslations("examBuilder");
  const [adding, setAdding] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  // Learners may be taking a published exam: no question appears or disappears.
  const published = exam.status === "published";
  const ids = exam.questions.map((question) => question.id);
  const move = (index: number, step: Step) =>
    startTransition(async () => {
      const answer = await orderQuestions(exam.id, swap(ids, index, step));
      startTransition(() => setResult(answer));
    });

  return (
    <>
      {exam.questions.map((question, index) => (
        <ExistingQuestion
          key={question.id}
          exam={exam.id}
          question={question}
          number={index + 1}
          isLast={index === ids.length - 1}
          published={published}
          disabled={pending}
          onMove={(step) => move(index, step)}
        />
      ))}
      <FormError result={result} />
      {published ? (
        <p className="text-15 text-muted m-0">{t("publishedNote")}</p>
      ) : adding ? (
        <NewQuestion exam={exam.id} number={ids.length + 1} onDone={() => setAdding(false)} />
      ) : (
        <Button
          type="button"
          {...outlineButton}
          className="self-start px-[22px]"
          onClick={() => setAdding(true)}
        >
          {t("addQuestion")}
        </Button>
      )}
    </>
  );
}

function ExistingQuestion({
  exam,
  question,
  number,
  isLast,
  published,
  disabled,
  onMove,
}: {
  exam: string;
  question: Schemas["AdminQuestionItem"];
  number: number;
  isLast: boolean;
  published: boolean;
  disabled: boolean;
  onMove: (step: Step) => void;
}) {
  const t = useTranslations("examBuilder");
  const tf = useTranslations("form");
  const [value, setValue] = useState(() => fromDraft(question));
  const [deleting, setDeleting] = useState(false);
  return (
    <Panel
      id={`question-${question.id}`}
      title={t("question", { n: number })}
      action={
        <RowMenu
          label={t("question", { n: number })}
          disabled={disabled}
          isFirst={number === 1}
          isLast={isLast}
          onMove={onMove}
          onDelete={published ? undefined : () => setDeleting(true)}
        />
      }
    >
      <ActionForm save={() => updateQuestion(exam, question.id, toDraft(value))}>
        {(saving) => (
          <>
            <QuestionFields
              value={value}
              onChange={(changed) => setValue((old) => ({ ...old, ...changed }))}
            />
            <Button type="submit" disabled={saving} className="self-start">
              {t("saveQuestion")}
            </Button>
          </>
        )}
      </ActionForm>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("deleteTitle", { n: number })}
        text={t("deleteText")}
        action={tf("delete")}
        run={() => deleteQuestion(exam, question.id)}
      />
    </Panel>
  );
}

function NewQuestion({
  exam,
  number,
  onDone,
}: {
  exam: string;
  number: number;
  onDone: () => void;
}) {
  const t = useTranslations("examBuilder");
  const tf = useTranslations("form");
  const [value, setValue] = useState(emptyQuestion);
  return (
    <Panel id="new-question" title={t("newQuestion", { n: number })}>
      <ActionForm
        save={async () => {
          const result = await addQuestion(exam, toDraft(value));
          if (result.ok) onDone();
          return result;
        }}
      >
        {(saving) => (
          <>
            <QuestionFields
              value={value}
              onChange={(changed) => setValue((old) => ({ ...old, ...changed }))}
            />
            <div className="flex flex-wrap gap-2.5">
              <Button type="submit" disabled={saving}>
                {tf("add")}
              </Button>
              <Button type="button" {...outlineButton} onClick={onDone}>
                {tf("cancel")}
              </Button>
            </div>
          </>
        )}
      </ActionForm>
    </Panel>
  );
}

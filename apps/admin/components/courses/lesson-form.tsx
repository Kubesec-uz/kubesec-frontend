"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { Repeater } from "@/components/forms/repeater";
import { SlugField, slugOf } from "@/components/forms/slug-field";
import { QuestionFields } from "@/components/questions/question-fields";
import { updateLesson } from "@/lib/actions/courses";
import { outlineButton } from "@/lib/buttons";
import { number, text } from "@/lib/form";
import { emptyQuestion, fromDraft, toDraft } from "@/lib/question";

type Content = Schemas["AdminLessonContent"];

/**
 * What a lesson has besides its texts: the slug, and the fields of its kind (a lab's task, a
 * quiz's questions; the kind cannot change). Since step 21 the title, the short title and the
 * text are written per language in the content editor, and the length is with the metadata, so
 * this form sends neither: the API leaves absent fields as they are.
 */
export function LessonForm({
  lesson,
  slugFixed,
}: {
  lesson: Schemas["AdminLessonDetail"];
  slugFixed: boolean;
}) {
  const t = useTranslations("lessonEditor");
  const { content } = lesson;
  // The lists are edited here; all other fields are read from the form.
  const [steps, setSteps] = useState(content.kind === "lab" ? (content.steps ?? []) : []);
  const [files, setFiles] = useState(content.kind === "lab" ? (content.files ?? []) : []);
  const [questions, setQuestions] = useState(
    content.kind === "quiz" ? content.questions.map(fromDraft) : [],
  );

  /** The kind's own content; `null` for a video or text lesson, which has none here. */
  const read = (form: FormData): Content | null => {
    switch (content.kind) {
      case "video":
      case "text":
        return null;
      case "lab":
        return {
          kind: "lab",
          name: text(form, "name"),
          description: text(form, "description"),
          hint: text(form, "hint"),
          template: text(form, "template") || null,
          steps,
          files,
        };
      case "quiz":
        return {
          kind: "quiz",
          passMark: number(form, "passMark") ?? content.passMark,
          questions: questions.map(toDraft),
        };
      case "visual":
        // The picture and its steps are edited in the visual lesson editor (step 21).
        return content;
    }
  };

  return (
    <ActionForm
      save={(form) => {
        const changed = read(form);
        return updateLesson(lesson.id, {
          ...(changed ? { content: changed } : {}),
          ...slugOf(form),
        });
      }}
    >
      <SlugField defaultValue={lesson.slug} fixed={slugFixed} />
      {content.kind === "video" ? <p className="text-14 text-muted m-0">{t("noUpload")}</p> : null}
      {content.kind === "lab" ? (
        <>
          <Field label={t("fields.labName")} hint={t("hints.labName")}>
            <Input
              lang={SOURCE_LANG}
              size="md"
              name="name"
              maxLength={200}
              defaultValue={content.name ?? ""}
            />
          </Field>
          <Field label={t("fields.labDescription")}>
            <Textarea
              lang={SOURCE_LANG}
              name="description"
              rows={5}
              defaultValue={content.description ?? ""}
            />
          </Field>
          <Repeater
            label={t("steps")}
            items={steps}
            onChange={setSteps}
            itemLabel={(n) => t("step", { n })}
            addLabel={t("addStep")}
            empty={{ text: "", command: "" }}
            max={100}
          >
            {(step, change) => (
              <>
                <Field label={t("fields.stepText")}>
                  <Textarea
                    lang={SOURCE_LANG}
                    rows={2}
                    required
                    value={step.text}
                    onChange={(event) => change({ text: event.target.value })}
                  />
                </Field>
                <Field label={t("fields.command")}>
                  <Input
                    size="md"
                    className="font-mono"
                    value={step.command}
                    onChange={(event) => change({ command: event.target.value })}
                  />
                </Field>
              </>
            )}
          </Repeater>
          <Repeater
            label={t("files")}
            items={files}
            onChange={setFiles}
            itemLabel={(n) => t("file", { n })}
            addLabel={t("addFile")}
            empty={{ name: "", content: "" }}
            max={20}
          >
            {(file, change) => (
              <>
                <Field label={t("fields.fileName")}>
                  <Input
                    size="md"
                    required
                    className="font-mono"
                    value={file.name}
                    onChange={(event) => change({ name: event.target.value })}
                  />
                </Field>
                <Field label={t("fields.fileContent")}>
                  <Textarea
                    rows={6}
                    className="font-mono"
                    value={file.content}
                    onChange={(event) => change({ content: event.target.value })}
                  />
                </Field>
              </>
            )}
          </Repeater>
          <Field label={t("fields.hint")}>
            <Textarea lang={SOURCE_LANG} name="hint" rows={2} defaultValue={content.hint ?? ""} />
          </Field>
          <Field label={t("fields.template")} hint={t("hints.template")}>
            <Input
              size="md"
              name="template"
              className="font-mono"
              defaultValue={content.template ?? ""}
            />
          </Field>
        </>
      ) : null}
      {content.kind === "quiz" ? (
        <>
          <Field label={t("fields.passMark")} className="max-w-[220px]">
            <Input
              size="md"
              type="number"
              name="passMark"
              required
              min={1}
              max={100}
              defaultValue={content.passMark}
            />
          </Field>
          <Repeater
            label={t("questions")}
            items={questions}
            onChange={setQuestions}
            itemLabel={(n) => t("question", { n })}
            addLabel={t("addQuestion")}
            empty={emptyQuestion}
            max={200}
          >
            {(question, change) => <QuestionFields value={question} onChange={change} />}
          </Repeater>
        </>
      ) : null}
      <Button type="submit" {...outlineButton} className="self-start px-[22px]">
        {t("saveSettings")}
      </Button>
    </ActionForm>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import { Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SOURCE_LANG } from "@/components/content";
import { ActionForm } from "@/components/forms/action-form";
import { MarkdownField } from "@/components/forms/markdown-field";
import { Repeater } from "@/components/forms/repeater";
import { SlugField, slugOf } from "@/components/forms/slug-field";
import { QuestionFields } from "@/components/questions/question-fields";
import { updateLesson } from "@/lib/actions/courses";
import { docToText, textToDoc } from "@/lib/blocks";
import { number, text } from "@/lib/form";
import { emptyQuestion, fromDraft, toDraft } from "@/lib/question";

type Content = Schemas["AdminLessonContent"];

/** The editor of one lesson: its names, and the fields of its kind (the kind cannot change). */
export function LessonForm({
  id,
  lesson,
  slugFixed,
}: {
  id: string;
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

  const read = (form: FormData): Content => {
    switch (content.kind) {
      case "video": {
        const minutes = number(form, "minutes") ?? 0;
        const total = minutes * 60 + (number(form, "seconds") ?? 0);
        return { kind: "video", durationSeconds: total || null };
      }
      case "text":
        return { kind: "text", blocks: textToDoc(text(form, "text")) };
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
    }
  };

  return (
    <ActionForm
      id={id}
      save={(form) =>
        updateLesson(lesson.id, {
          title: text(form, "title"),
          shortTitle: text(form, "shortTitle") || null,
          content: read(form),
          ...slugOf(form),
        })
      }
    >
      <div className="flex flex-wrap gap-3.5">
        <Field label={t("fields.title")} className="flex-[2_1_300px]">
          <Input
            lang={SOURCE_LANG}
            size="md"
            name="title"
            required
            maxLength={200}
            defaultValue={lesson.title}
          />
        </Field>
        <Field
          label={t("fields.shortTitle")}
          hint={t("hints.shortTitle")}
          className="flex-[1_1_220px]"
        >
          <Input
            lang={SOURCE_LANG}
            size="md"
            name="shortTitle"
            maxLength={200}
            defaultValue={lesson.shortTitle ?? ""}
          />
        </Field>
      </div>
      <SlugField defaultValue={lesson.slug} fixed={slugFixed} />
      {content.kind === "video" ? <VideoFields seconds={content.durationSeconds ?? 0} /> : null}
      {content.kind === "text" ? (
        <MarkdownField
          name="text"
          tools={["h2", "code", "inlineCode", "link", "callout"]}
          rows={18}
          defaultValue={docToText(content.blocks)}
        />
      ) : null}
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
    </ActionForm>
  );
}

function VideoFields({ seconds }: { seconds: number }) {
  const t = useTranslations("lessonEditor");
  return (
    <>
      <div className="flex flex-wrap gap-3.5">
        <Field label={t("fields.minutes")} className="max-w-[160px]">
          <Input
            size="md"
            type="number"
            name="minutes"
            min={0}
            max={1439}
            defaultValue={Math.floor(seconds / 60)}
          />
        </Field>
        <Field label={t("fields.seconds")} className="max-w-[160px]">
          <Input
            size="md"
            type="number"
            name="seconds"
            min={0}
            max={59}
            defaultValue={seconds % 60}
          />
        </Field>
      </div>
      <p className="text-14 text-muted m-0">{t("noUpload")}</p>
    </>
  );
}

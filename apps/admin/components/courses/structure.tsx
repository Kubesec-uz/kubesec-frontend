"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ConfirmDialog, TitleDialog } from "@/components/forms/ask-dialog";
import { RowMenu } from "@/components/forms/row-menu";
import {
  addModule,
  deleteLesson,
  deleteModule,
  orderCourse,
  renameModule,
} from "@/lib/actions/courses";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";
import { moveLesson, moveModule, outlineOf, type Outline } from "@/lib/outline";
import { lessonKindTone } from "@/lib/tones";

type Asking = { what: "rename" | "deleteModule" | "deleteLesson"; id: string; title: string };

/** "Kurs tuzilishi" of AdminCourseEditor.dc.html: the modules and lessons, in their order. */
export function Structure({
  course,
  modules,
  published,
}: {
  course: string;
  modules: Schemas["AdminModule"][];
  /** Nothing can be deleted from a published course: learners may be in the middle of it. */
  published: boolean;
}) {
  const t = useTranslations("courseEditor");
  const tf = useTranslations("form");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();

  const outline = outlineOf(modules);
  const move = (next: Outline) =>
    startTransition(async () => {
      const answer = await orderCourse(course, next);
      startTransition(() => setResult(answer));
    });
  const dialog = {
    open: asking !== null,
    onOpenChange: (open: boolean) => (open ? undefined : setAsking(null)),
  };

  return (
    <>
      {modules.length === 0 ? <p className="text-15 text-muted m-0">{t("noModules")}</p> : null}
      {modules.map((module, m) => (
        <div
          key={module.id}
          className="border-line bg-base flex flex-col gap-2 rounded-lg border p-3.5"
        >
          <div className="text-15 text-fg flex items-center justify-between gap-3 font-semibold">
            <span className="flex min-w-0 items-center gap-2">
              <RowMenu
                label={module.title}
                disabled={pending}
                isFirst={m === 0}
                isLast={m === modules.length - 1}
                onMove={(step) => move(moveModule(outline, module.id, step))}
                onRename={() => setAsking({ what: "rename", ...module })}
                onDelete={
                  published ? undefined : () => setAsking({ what: "deleteModule", ...module })
                }
              />
              <span className="min-w-0 wrap-anywhere">{module.title}</span>
            </span>
            <Link
              href={routes.newLesson(course, module.id)}
              aria-label={t("addLessonTo", { module: module.title })}
              className="touch-target text-13 text-accent hover:text-accent-hover shrink-0 font-medium"
            >
              {t("addLesson")}
            </Link>
          </div>
          {module.lessons.map((lesson, l) => (
            <div
              key={lesson.id}
              className="rounded-input bg-surface text-14 text-body flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <RowMenu
                  label={lesson.title}
                  disabled={pending}
                  isFirst={m === 0 && l === 0}
                  isLast={m === modules.length - 1 && l === module.lessons.length - 1}
                  onMove={(step) => move(moveLesson(outline, lesson.id, step))}
                  onDelete={
                    published ? undefined : () => setAsking({ what: "deleteLesson", ...lesson })
                  }
                />
                <Link
                  href={routes.lesson(course, lesson.id)}
                  className="text-body hover:text-accent-hover min-w-0 wrap-anywhere"
                >
                  {lesson.title}
                </Link>
              </span>
              <Badge tone={lessonKindTone[lesson.kind]}>{t(`kind.${lesson.kind}`)}</Badge>
            </div>
          ))}
        </div>
      ))}
      <FormError result={result} />
      <TitleDialog
        open={adding}
        onOpenChange={setAdding}
        trigger={
          <Button {...outlineButton} className="justify-start px-[22px]">
            {t("addModule")}
          </Button>
        }
        title={t("newModule")}
        text={t("newModuleText")}
        label={t("moduleTitle")}
        action={tf("add")}
        run={(title) => addModule(course, title)}
      />
      {asking?.what === "rename" ? (
        <TitleDialog
          {...dialog}
          title={t("renameModule")}
          text={asking.title}
          label={t("moduleTitle")}
          defaultValue={asking.title}
          action={tf("save")}
          run={(title) => renameModule(asking.id, title)}
        />
      ) : null}
      {asking && asking.what !== "rename" ? (
        <ConfirmDialog
          {...dialog}
          title={t(`${asking.what}.title`, { title: asking.title })}
          text={t(`${asking.what}.text`)}
          action={tf("delete")}
          run={() =>
            asking.what === "deleteModule" ? deleteModule(asking.id) : deleteLesson(asking.id)
          }
        />
      ) : null}
    </>
  );
}

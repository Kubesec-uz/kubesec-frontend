"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, createFlip, releaseDrag, startDragReorder, type Box } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  useLayoutEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type PointerEvent,
} from "react";
import { contentLang } from "@/components/content";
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

/** `items` with the one at `from` taken out and put back at `to`. */
function reorder<T>(items: T[], from: number, to: number): T[] {
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved !== undefined) copy.splice(to, 0, moved);
  return copy;
}

/** The modules and lessons in the order of `outline` (a move shown before the API answers). */
function arrange(modules: Schemas["AdminModule"][], outline: Outline): Schemas["AdminModule"][] {
  const lessons = new Map(modules.flatMap((module) => module.lessons).map((l) => [l.id, l]));
  return outline.flatMap((order) => {
    const found = modules.find((item) => item.id === order.id);
    if (!found) return [];
    return [{ ...found, lessons: order.lessons.flatMap((id) => lessons.get(id) ?? []) }];
  });
}

/**
 * "Kurs tuzilishi" of AdminCourseEditor.dc.html: the modules and lessons, in their order. The
 * "⋮⋮" handles drag them (modules among modules, lessons within their module); their menus and
 * Alt+↑/↓ move them one place. A move shows at once and is saved behind it; everything slides
 * to its new place (FLIP), and the new place is announced.
 */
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
  const [, startTransition] = useTransition();
  const [outline, showOutline] = useOptimistic(outlineOf(modules));
  const shown = arrange(modules, outline);
  // Said to screen readers after a move: where the item is now.
  const [moved, setMoved] = useState("");

  // Moving an item reorders the page, which drops the focus; the handle that had it gets it back.
  const focused = useRef<Element | null>(null);

  /**
   * Shows `next` at once, saves it, and says where `id` went. The handles stay usable while it
   * saves: each move sends the whole order, so the last one wins.
   */
  const move = (next: Outline, id: string, title: string) => {
    focused.current = document.activeElement;
    const m = next.findIndex((module) => module.id === id || module.lessons.includes(id));
    const lesson = next[m]?.lessons.indexOf(id) ?? -1;
    setMoved(
      lesson < 0
        ? t("moved.module", { title, n: m + 1 })
        : t("moved.lesson", { title, module: m + 1, n: lesson + 1 }),
    );
    startTransition(async () => {
      showOutline(next);
      const answer = await orderCourse(course, next);
      startTransition(() => setResult(answer));
    });
  };

  // Every change of order slides the items to their new places: the modules in their list,
  // each module's lessons in it (so a moving module does not move its lessons twice).
  const list = useRef<HTMLDivElement>(null);
  const flips = useRef(new Map<string, ReturnType<typeof createFlip>>());
  const dropped = useRef<Map<string, Box> | undefined>(undefined);
  const order = outline.map((module) => `${module.id}:${module.lessons.join(",")}`).join(" ");
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const lists = [root, ...root.querySelectorAll<HTMLElement>(":scope > [data-flip]")];
    for (const element of lists) {
      releaseDrag(element);
      const key = element === root ? "" : (element.dataset.flip ?? "");
      const flip = flips.current.get(key) ?? createFlip({ items: ":scope > [data-flip]" });
      flips.current.set(key, flip);
      flip(element, dropped.current);
    }
    dropped.current = undefined;
    const was = focused.current;
    focused.current = null;
    if (was instanceof HTMLElement && root.contains(was) && document.activeElement !== was) {
      was.focus();
    }
  }, [order]);

  /** The handle's press: drags the item to a new place in its list, or opens its menu. */
  const drag =
    (reordered: (from: number, to: number) => Outline, id: string, title: string) =>
    (event: PointerEvent<HTMLElement>, openMenu: () => void) =>
      startDragReorder(event, {
        onTap: openMenu,
        onDrop: (from, to, seen) => {
          dropped.current = seen;
          move(reordered(from, to), id, title);
        },
      });

  const dialog = {
    open: asking !== null,
    onOpenChange: (open: boolean) => (open ? undefined : setAsking(null)),
  };

  return (
    <>
      {shown.length === 0 ? <p className="text-15 text-muted m-0">{t("noModules")}</p> : null}
      {shown.length > 0 ? (
        <div ref={list} className="flex flex-col gap-3.5">
          {shown.map((module, m) => (
            <div
              key={module.id}
              data-flip={module.id}
              className="border-line bg-base drag-item flex flex-col gap-2 rounded-lg border p-3.5"
            >
              <div className="text-15 text-fg flex items-center justify-between gap-3 font-semibold">
                <span className="flex min-w-0 items-center gap-2">
                  <RowMenu
                    label={module.title}
                    isFirst={m === 0}
                    isLast={m === shown.length - 1}
                    onMove={(step) =>
                      move(moveModule(outline, module.id, step), module.id, module.title)
                    }
                    onDrag={drag((from, to) => reorder(outline, from, to), module.id, module.title)}
                    onRename={() => setAsking({ what: "rename", ...module })}
                    onDelete={
                      published ? undefined : () => setAsking({ what: "deleteModule", ...module })
                    }
                  />
                  <span lang={contentLang(module)} className="min-w-0 wrap-anywhere">
                    {module.title}
                  </span>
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
                  data-flip={lesson.id}
                  className="rounded-input bg-surface text-14 text-body drag-item flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <RowMenu
                      label={lesson.title}
                      isFirst={m === 0 && l === 0}
                      isLast={m === shown.length - 1 && l === module.lessons.length - 1}
                      onMove={(step) =>
                        move(moveLesson(outline, lesson.id, step), lesson.id, lesson.title)
                      }
                      onDrag={drag(
                        (from, to) =>
                          outline.map((item) =>
                            item.id === module.id
                              ? { ...item, lessons: reorder(item.lessons, from, to) }
                              : item,
                          ),
                        lesson.id,
                        lesson.title,
                      )}
                      onDelete={
                        published ? undefined : () => setAsking({ what: "deleteLesson", ...lesson })
                      }
                    />
                    <Link
                      href={routes.lesson(course, lesson.id)}
                      lang={contentLang(lesson)}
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
        </div>
      ) : null}
      <span role="status" className="visually-hidden">
        {moved}
      </span>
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

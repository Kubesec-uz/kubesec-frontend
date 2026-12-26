"use client";

import { Button, cn } from "@kubesec/ui/core";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { RichText } from "./rich-text.tsx";
import { SceneLegend, VisualScene, type SceneLabels } from "./scene.tsx";
import type { StepCode, VisualLesson } from "./types.ts";

export type PlayerLabels = {
  /** The name of the whole player, e.g. "Vizual dars: NetworkPolicy qanday ishlaydi". */
  player: string;
  /** "Qadam 2 / 6" */
  stepOf: (step: number, total: number) => string;
  /** The name of the step buttons, e.g. "Qadamlar". */
  steps: string;
  previous: string;
  next: string;
  /** "Siz nimani oʻrganasiz" */
  goals: string;
  /** Read out: "5 tadan 3 tasi oʻrganildi". */
  goalsDone: (done: number, total: number) => string;
  goalDone: string;
  goalOpen: string;
  code: string;
  copy: string;
  copied: string;
  /** "ENDI OʻZINGIZ" */
  labEyebrow: string;
  /** "Lab: NetworkPolicy — default-deny" */
  lab: (title: string) => string;
  completed: string;
  completeFailed: string;
  retry: string;
  /** "Rasm: Avval hammasini yopamiz" */
  picture: (stepTitle: string) => string;
  scene: Omit<SceneLabels, "picture">;
};

type Reported = "idle" | "sending" | "done" | "failed";

function CopyCode({ code, labels }: { code: StepCode; labels: PlayerLabels }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className="border-line bg-code rounded-md border">
      <div className="border-line flex items-center justify-between gap-3 border-b py-1.5 pr-1.5 pl-3.5">
        <span className="text-12 text-subtle font-mono">{code.language}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-13 min-h-9 px-3 py-1"
          onClick={() => {
            void navigator.clipboard?.writeText(code.text).then(() => setCopied(true));
          }}
        >
          {copied ? labels.copied : labels.copy}
        </Button>
        <span role="status" className="visually-hidden">
          {copied ? labels.copied : ""}
        </span>
      </div>
      <pre
        // Long lines scroll inside the box; the box takes the focus so that keys can scroll it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={labels.code}
        data-language={code.language}
        className="text-12 text-body m-0 overflow-x-auto px-3.5 py-3 font-mono leading-[1.6] whitespace-pre"
      >
        <code>{code.text}</code>
      </pre>
    </div>
  );
}

/** A key pressed while typing, or in a box that scrolls with the arrows, is not ours. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.closest("input, textarea, select, pre, [role='textbox']") !== null;
}

/**
 * A visual lesson that is stepped through: the picture, the step's text, the goals and the step
 * buttons. Left and Right change the step while the focus is inside the player (not while
 * typing), Home and End go to the first and last step. On the last step the lab card appears
 * when the lesson has a lab, and `onComplete` is called once.
 */
export function VisualPlayer({
  lesson,
  labels,
  initialStep = 0,
  completed = false,
  onComplete,
  onStep,
  labHref,
  renderLabLink,
  headingLevel = 2,
  lang,
  langOf,
  className,
}: {
  lesson: VisualLesson;
  labels: PlayerLabels;
  initialStep?: number;
  /** The lesson already counts: nothing is reported. */
  completed?: boolean;
  /** Reports the lesson complete; `false` or a rejection is shown with a "try again". */
  onComplete?: () => Promise<boolean | void> | boolean | void;
  onStep?: (index: number) => void;
  /** Where the lab card leads; without it the card is text only. */
  labHref?: string;
  /** The app's own link (a router link) for the lab card. */
  renderLabLink?: (props: { href: string; className: string; children: ReactNode }) => ReactNode;
  headingLevel?: 2 | 3;
  /** The language of the lesson's texts (`lesson.locale`), when it is not the page's. */
  lang?: string;
  /**
   * The language of one text (a string, or a step's text nodes) when it is not `lang`: the
   * editor's preview shows an untranslated text in Uzbek and says so.
   */
  langOf?: (value: unknown) => string | undefined;
  className?: string;
}) {
  const id = useId();
  const at = (value: unknown) => langOf?.(value) ?? lang;
  const total = lesson.steps.length;
  const clamp = (value: number) => Math.min(Math.max(value, 0), total - 1);
  const [index, setIndex] = useState(() => clamp(initialStep));
  const [reached, setReached] = useState(() => clamp(initialStep));
  const [announcement, setAnnouncement] = useState<{ where: string; what: string } | null>(null);
  const [reported, setReported] = useState<Reported>(completed ? "done" : "idle");
  const root = useRef<HTMLElement>(null);
  const pills = useRef<HTMLOListElement>(null);
  const sent = useRef(completed);
  const current = clamp(index);
  const step = lesson.steps[current];
  const last = current === total - 1;

  const go = (to: number) => {
    const next = clamp(to);
    if (next === current) return;
    const target = lesson.steps[next];
    setIndex(next);
    setReached((old) => Math.max(old, next));
    if (target) {
      setAnnouncement({
        where: labels.stepOf(next + 1, total),
        what: `${target.title}. ${target.description}`,
      });
    }
    onStep?.(next);
  };
  // The newest `go` for the key listener, which is attached once.
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (typing(event.target)) return;
      const to = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      goRef.current(Number(element.dataset.step ?? 0) + to);
    };
    element.addEventListener("keydown", onKey);
    return () => element.removeEventListener("keydown", onKey);
  }, []);

  const report = () => {
    if (!onComplete) return;
    setReported("sending");
    Promise.resolve()
      .then(onComplete)
      .then(
        (ok) => setReported(ok === false ? "failed" : "done"),
        () => setReported("failed"),
      );
  };
  const reportRef = useRef(report);
  useEffect(() => {
    reportRef.current = report;
  });
  // The last step is the proof that the lesson was read: reported once, when it is first shown.
  useEffect(() => {
    if (!last || sent.current) return;
    sent.current = true;
    reportRef.current();
  }, [last]);

  // The current step's button stays in view when the row of buttons scrolls.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const list = pills.current;
    const button = list?.querySelector<HTMLElement>("[aria-current='step']");
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    const left = button.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft) list.scrollLeft = left;
    else if (left + button.offsetWidth > list.scrollLeft + list.clientWidth)
      list.scrollLeft = left + button.offsetWidth - list.clientWidth;
  }, [current]);

  if (!step) return null;
  const Heading = `h${headingLevel}` as const;
  const Sub = `h${headingLevel + 1}` as "h3" | "h4";
  const goalsDone = last
    ? lesson.goals.length
    : Math.floor((lesson.goals.length * (reached + 1)) / total);
  const card = "border-line-strong bg-surface rounded-xl border";
  const lab = lesson.labTemplate;
  const labClass = cn(
    "border-line-success flex items-center justify-between gap-3 rounded-card border px-[18px] py-4 no-underline",
    "bg-[linear-gradient(135deg,rgba(52,211,153,.16),rgba(12,16,24,.9))]",
  );
  const labBody = lab ? (
    <>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-12 tracking-8 text-green-light font-semibold uppercase">
          {labels.labEyebrow}
        </span>
        <span lang={lang} className="text-15 text-fg font-semibold wrap-anywhere">
          {labels.lab(lab.title)}
        </span>
      </span>
      <span aria-hidden="true" className="text-20 text-green-light">
        →
      </span>
    </>
  ) : null;

  return (
    <section
      ref={root}
      aria-label={labels.player}
      data-visual-player={lesson.slug}
      data-step={current}
      className={cn("@container flex min-w-0 flex-col gap-4", className)}
    >
      <div className="flex min-w-0 flex-col gap-4 @[56rem]:flex-row">
        <div
          className={cn(
            card,
            "flex min-w-0 flex-col gap-2 p-3.5 @[56rem]:flex-[1_1_0] @[56rem]:p-[18px]",
          )}
        >
          <SceneLegend labels={{ ...labels.scene, picture: "" }} />
          <VisualScene
            scene={lesson.scene}
            step={step}
            id={`${id}scene`}
            lang={lang}
            langOf={langOf}
            labels={{ picture: labels.picture(step.title) }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-3.5 @[56rem]:w-[340px] @[56rem]:shrink-0">
          <div className={cn(card, "flex flex-col gap-3 p-5")} data-step-panel>
            <div className="flex items-center justify-between gap-3">
              <span className="text-13 text-subtle">{labels.stepOf(current + 1, total)}</span>
              {step.short ? (
                <span
                  lang={at(step.short)}
                  className="border-line-accent bg-accent-soft text-12 text-accent-hover rounded-pill border px-2.5 py-0.5 font-semibold"
                >
                  {step.short}
                </span>
              ) : null}
            </div>
            <Heading
              lang={at(step.title)}
              className="font-heading text-20 text-fg m-0 leading-[1.25] font-bold wrap-anywhere"
            >
              {step.title}
            </Heading>
            <div
              lang={at(step.text)}
              className="text-15 text-muted flex flex-col gap-2.5 leading-[1.65] wrap-anywhere"
            >
              <RichText nodes={step.text} />
            </div>
            {step.points.length > 0 ? (
              <ul lang={lang} className="m-0 flex list-none flex-col gap-2 p-0">
                {step.points.map((point, i) => (
                  <li
                    key={i}
                    lang={at(point)}
                    className="text-14 text-body flex gap-2.5 leading-normal wrap-anywhere"
                  >
                    <span
                      aria-hidden="true"
                      className="bg-success-soft text-11 text-green-light mt-0.5 flex size-[18px] flex-none items-center justify-center rounded-full"
                    >
                      ✓
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            ) : null}
            {step.code ? <CopyCode key={step.id} code={step.code} labels={labels} /> : null}
          </div>
          {last && lab && labBody ? (
            labHref ? (
              renderLabLink ? (
                renderLabLink({ href: labHref, className: labClass, children: labBody })
              ) : (
                <a href={labHref} className={labClass} data-lab-card={lab.id}>
                  {labBody}
                </a>
              )
            ) : (
              <div className={labClass} data-lab-card={lab.id}>
                {labBody}
              </div>
            )
          ) : null}
          {lesson.goals.length > 0 ? (
            <div className={cn(card, "flex flex-col gap-2.5 px-5 py-[18px]")} data-goals>
              <div className="flex items-baseline justify-between gap-3">
                <Sub className="text-14 text-fg m-0 font-semibold">{labels.goals}</Sub>
                <span className="text-13 text-subtle">
                  <span aria-hidden="true">
                    {goalsDone}/{lesson.goals.length}
                  </span>
                  <span className="visually-hidden">
                    {labels.goalsDone(goalsDone, lesson.goals.length)}
                  </span>
                </span>
              </div>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {lesson.goals.map((goal, i) => {
                  const done = i < goalsDone;
                  return (
                    <li
                      key={i}
                      data-learned={done}
                      className={cn(
                        "text-14 flex items-start gap-2.5 wrap-anywhere",
                        done ? "text-body" : "text-muted",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "text-10 mt-0.5 flex size-4 flex-none items-center justify-center rounded-full font-bold",
                          done ? "bg-green-light text-base" : "border-line-stronger border",
                        )}
                      >
                        {done ? "✓" : ""}
                      </span>
                      <span>
                        <span className="visually-hidden">
                          {done ? labels.goalDone : labels.goalOpen}:{" "}
                        </span>
                        <span lang={at(goal)}>{goal}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <nav
        aria-label={labels.steps}
        className={cn(
          card,
          "flex min-w-0 flex-col gap-3 p-3 @[42rem]:flex-row @[42rem]:items-center",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {/* Narrow: numbers only, and the name of the current step in words below them. */}
          <ol
            ref={pills}
            className="m-0 flex min-w-0 list-none flex-wrap gap-1.5 p-0 @[42rem]:flex-nowrap @[42rem]:overflow-x-auto @[42rem]:p-1"
          >
            {lesson.steps.map((item, i) => (
              <li key={item.id} className="flex-none">
                <button
                  type="button"
                  aria-current={i === current ? "step" : undefined}
                  data-visited={i <= reached}
                  onClick={() => go(i)}
                  className={cn(
                    "text-13 rounded-input flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 border px-3.5 font-semibold whitespace-nowrap",
                    "duration-fast ease-standard transition-colors motion-reduce:transition-none",
                    i === current
                      ? "border-nav-active bg-nav-active text-base"
                      : i <= reached
                        ? "border-line-accent bg-accent-soft text-accent-hover hover:border-accent"
                        : "border-line-strong text-muted hover:border-line-stronger hover:text-fg bg-transparent",
                  )}
                >
                  <span>{i + 1}</span>{" "}
                  <span
                    lang={at(item.short ?? item.title)}
                    className="@max-[42rem]:visually-hidden"
                  >
                    {item.short ?? item.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p
            aria-hidden="true"
            data-current-step
            className="text-13 text-body m-0 px-1 @[42rem]:hidden"
          >
            {current + 1}.{" "}
            <span lang={at(step.short ?? step.title)}>{step.short ?? step.title}</span>
          </p>
        </div>
        <div className="flex flex-none flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={current === 0}
            onClick={() => go(current - 1)}
          >
            <span aria-hidden="true">‹</span> {labels.previous}
          </Button>
          <Button type="button" size="sm" disabled={last} onClick={() => go(current + 1)}>
            {labels.next} <span aria-hidden="true">›</span>
          </Button>
        </div>
      </nav>

      <div aria-live="polite" aria-atomic="true" className="visually-hidden" data-announcement>
        {announcement ? (
          <>
            {announcement.where}. <span lang={at(step.title)}>{announcement.what}</span>
          </>
        ) : null}
      </div>
      <div role="status" className="text-14 flex flex-wrap items-center gap-3 empty:hidden">
        {onComplete && reported === "done" ? (
          <span className="text-green-light font-semibold" data-completed>
            {labels.completed}
          </span>
        ) : null}
        {reported === "failed" ? (
          <>
            <span className="text-danger">{labels.completeFailed}</span>
            <Button type="button" variant="outline" size="sm" onClick={report}>
              {labels.retry}
            </Button>
          </>
        ) : null}
      </div>
    </section>
  );
}

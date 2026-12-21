"use client";

import {
  Badge,
  BellIcon,
  Button,
  Card,
  CertificateCard,
  Comment,
  Confetti,
  CountUp,
  Cursor,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  FlipGroup,
  Good,
  IconButton,
  IndicatorDot,
  LessonListItem,
  NotificationItem,
  Presence,
  ProgressBar,
  ProgressRing,
  Prompt,
  Reveal,
  SaveStatus,
  Skeleton,
  Spinner,
  Stagger,
  StepProgress,
  TerminalOutput,
  TypeLines,
  Warn,
  cn,
  createFlip,
  releaseDrag,
  startDragReorder,
  type Box,
  type Column,
} from "@kubesec/ui";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { slideIn } from "@/components/learn/complete-lesson";
import { PointsLine } from "@/components/learn/points-earned";
import * as m from "@/lib/mock/showcase";
import { Demo, Matrix, forced } from "./board";

/** Its children again from the start (a new mount) at each press of «Qayta». */
function Replay({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h3 className="text-12 text-subtle m-0 font-mono font-normal">{label}</h3>
        <Button variant="ghost" size="sm" className="px-3 py-1" onClick={() => setRun(run + 1)}>
          Qayta
        </Button>
      </div>
      <div key={run} className={className ?? "flex flex-wrap items-center gap-3"}>
        {children}
      </div>
    </div>
  );
}

const UTILITIES = [
  "motion-up",
  "motion-fade",
  "motion-pop",
  "motion-shift",
  "motion-shift-enter",
  "motion-shake",
  "motion-highlight",
  "motion-pulse",
  "motion-float",
] as const;

/** The primitives of `@kubesec/ui/motion` and the CSS utilities, each replayable. */
export function MotionDemos() {
  const [present, setPresent] = useState(true);
  const [order, setOrder] = useState(["a", "b", "c", "d", "e"]);
  return (
    <>
      <Replay
        label="Reveal (on scroll, once) · Stagger (60 ms apart)"
        className="flex flex-col gap-4"
      >
        <Reveal>
          <Card className="px-5 py-4">
            <span className="text-15 text-fg">Reveal: rises when it scrolls into view</span>
          </Card>
        </Reveal>
        <Stagger className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
          {["1-modul", "2-modul", "3-modul", "4-modul", "5-modul", "6-modul"].map((label) => (
            <Card key={label} className="text-14 text-body px-4 py-3">
              {label}
            </Card>
          ))}
        </Stagger>
      </Replay>
      <Replay label="CountUp · ProgressBar and ProgressRing fill to their value · StepProgress">
        <span className="font-heading text-40 text-fg font-bold">
          <CountUp value={12400} />
        </span>
        <span className="font-heading text-40 text-fg font-bold">
          <CountUp value={4.8} decimals={1} />
        </span>
        <div className="w-64">
          <ProgressBar value={64} label="Kurs progressi" />
        </div>
        <ProgressRing value={75} highlighted />
        <div className="w-64">
          <StepProgress label="Savollar" doneColor="accent" steps={m.homeQuiz.steps} />
        </div>
      </Replay>
      <Replay label="TypeLines (the landing's terminal) with the blinking cursor">
        <TerminalOutput boxed className="w-full max-w-[560px]">
          <TypeLines
            prompt={<Prompt>student@lab:~$</Prompt>}
            cursor
            lines={[
              { command: "kubectl get pods -n team-a" },
              { output: "NAME    READY   STATUS    RESTARTS" },
              { output: "debug   1/1     Running   0" },
              { command: "kubectl delete pod debug -n team-a" },
              { output: 'pod "debug" deleted' },
            ]}
          />
        </TerminalOutput>
      </Replay>
      <Demo label="Presence: the unread dot fades out instead of vanishing">
        <IconButton aria-label="Bildirishnomalar">
          <BellIcon />
          <Presence present={present}>
            <IndicatorDot />
          </Presence>
        </IconButton>
        <Button variant="outline" size="sm" onClick={() => setPresent(!present)}>
          {present ? "Mark read" : "New notification"}
        </Button>
      </Demo>
      <Demo label="FLIP: a new order slides into place (FlipGroup)" className="flex flex-col gap-3">
        <FlipGroup watch={order.join(" ")} className="flex flex-col gap-2">
          {order.map((key, i) => (
            <Card key={key} data-flip={key} className="text-14 text-body px-4 py-2.5">
              {i + 1}. {key.toUpperCase()} oʻrin
            </Card>
          ))}
        </FlipGroup>
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setOrder([...order.slice(1), order[0]!])}
        >
          Reorder
        </Button>
      </Demo>
      <Replay
        label="CSS utilities (reduced: a short fade, or nothing for loops)"
        className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4"
      >
        {UTILITIES.map((name) => (
          <Card
            key={name}
            className={cn("text-13 text-body relative px-4 py-3 font-mono", name)}
            style={{ "--ks-shift": "16px", "--ks-shake": "4px" } as CSSProperties}
          >
            {name}
          </Card>
        ))}
        <Card className="text-13 text-body flex items-center gap-3 px-4 py-3 font-mono">
          <Spinner /> spinner
        </Card>
        <Card className="text-13 text-body px-4 py-3 font-mono">
          motion-blink <Cursor />
        </Card>
      </Replay>
    </>
  );
}

const LESSONS = [
  { title: "Pod hujum yuzasi", kind: "video", duration: "6:41" },
  { title: "Konteynerdan qochish misollari", kind: "text", duration: "8 daq" },
  { title: "Lab 01: rootʼni taqiqlash", kind: "lab", duration: "25 daq" },
] as const;

/** Completing a lesson, a course, an exam question and its result. */
export function LearningDemos() {
  const [done, setDone] = useState(1);
  const [counted, setCounted] = useState(0);
  const next = useRef<HTMLAnchorElement>(null);
  return (
    <>
      <Demo label="Lesson complete: the sidebar check draws, +N pops and the total counts, the next lesson slides in">
        <Card className="w-80 overflow-hidden">
          <ul className="m-0 list-none p-0">
            {LESSONS.map((lesson, i) => (
              <li key={lesson.title}>
                <LessonListItem
                  variant="sidebar"
                  kind={lesson.kind}
                  title={lesson.title}
                  duration={lesson.duration}
                  done={i < done}
                  current={i === done}
                  doneLabel="Tugatilgan"
                />
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex flex-col items-start gap-3">
          <Button
            variant="success"
            size="md"
            disabled={done >= LESSONS.length}
            onClick={() => {
              setDone(done + 1);
              setCounted(counted + 1);
              if (next.current) slideIn(next.current);
            }}
          >
            Darsni tugatish
          </Button>
          {counted ? (
            <PointsLine
              key={counted}
              before={120 + (counted - 1) * 10}
              after={120 + counted * 10}
            />
          ) : null}
          <Button asChild size="sm">
            <a ref={next} href="#learning">
              Keyingi: Pod Security Admission →
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDone(1);
              setCounted(0);
            }}
          >
            Reset
          </Button>
        </div>
      </Demo>
      <Demo label="Course complete: one-time celebration (reduced: the badge only), then the certificate rises">
        <CourseDone />
      </Demo>
      <Demo label="Exam: the timer pulses in the last five minutes; the next question slides in">
        <span
          role="timer"
          aria-label="Qolgan vaqt"
          className="rounded-pill border-line-warning bg-warning-soft text-14 text-warning motion-pulse border px-3.5 py-[9px] font-mono font-semibold"
        >
          <span aria-hidden="true">⏱ </span>04:59
        </span>
        <ExamQuestions />
      </Demo>
      <Replay label="Exam result: the score counts up, the answers come one by one">
        <div className="flex flex-col gap-4">
          <span className="font-heading text-56 text-fg font-bold">
            <CountUp value={7} />
            /10
          </span>
          <Stagger asChild>
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {["1-savol", "2-savol", "3-savol", "4-savol"].map((label, i) => (
                <li
                  key={label}
                  className="border-line bg-surface rounded-input text-14 text-body flex w-80 justify-between border px-4 py-2.5"
                >
                  {label}
                  <Badge
                    tone={i === 2 ? "danger" : "green"}
                    className="motion-pop [--ks-delay:calc(var(--ks-i,0)_*_var(--stagger)_+_var(--duration-base))]"
                  >
                    {i === 2 ? "Xato" : "Toʻgʻri"}
                  </Badge>
                </li>
              ))}
            </ol>
          </Stagger>
        </div>
      </Replay>
    </>
  );
}

function CourseDone() {
  const [open, setOpen] = useState(false);
  const [issued, setIssued] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setIssued(false);
        if (next) setTimeout(() => setIssued(true), 1200);
      }}
    >
      <Button variant="success" size="md" onClick={() => setOpen(true)}>
        Kursni tugatish
      </Button>
      <DialogContent className="items-center text-center">
        <Confetti className="[--ks-burst-y:56px] max-md:[--ks-burst-y:44px]" />
        <div className="flex w-full flex-col items-center gap-3 pt-2">
          <Badge variant="soft" tone="green" size="md" className="motion-pop">
            Kurs tugatildi
          </Badge>
          <DialogTitle>Tabriklaymiz!</DialogTitle>
          <DialogDescription>«Pod Security Standards» kursini tugatdingiz.</DialogDescription>
        </div>
        {issued ? (
          <div
            className="motion-up w-full text-left"
            style={{ "--ks-delay": "300ms" } as CSSProperties}
          >
            <CertificateCard
              compact
              title="Pod Security Standards"
              meta="KS-2026-0001 · 18.12.2026"
              verifiedLabel="Tasdiqlangan"
              actions={
                <a href="#learning" className="touch-target text-accent hover:text-accent-hover">
                  Sertifikatlar
                </a>
              }
            />
          </div>
        ) : (
          <Skeleton className="h-[150px] w-full rounded-lg" />
        )}
        <DialogFooter className="w-full">
          <DialogClose asChild>
            <Button variant="outline">Yopish</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const QUESTIONS = [
  "Pod rootʼsiz ishlashi uchun qaysi maydon kerak?",
  "Pod Security Admission qaysi darajalarni biladi?",
  "baseline darajasi nimani taqiqlaydi?",
];

/** The exam's question change: from the right after "Keyingi", from the left after "Oldingi". */
function ExamQuestions() {
  const [current, setCurrent] = useState(0);
  const [came, setCame] = useState(0);
  const go = (step: number) => {
    setCame(step);
    setCurrent(current + step);
  };
  return (
    <div className="flex w-[420px] max-w-full flex-col gap-3">
      <div
        key={current}
        className={cn("text-16 text-fg", came !== 0 && "motion-shift")}
        style={{ "--ks-shift": `${came * 16}px` } as CSSProperties}
      >
        {current + 1}. {QUESTIONS[current]}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={current === 0} onClick={() => go(-1)}>
          Oldingi
        </Button>
        <Button size="sm" disabled={current === QUESTIONS.length - 1} onClick={() => go(1)}>
          Keyingi
        </Button>
      </div>
    </div>
  );
}

type Place = { name: string; kube: number; me?: boolean };
const PERIODS: Record<string, Place[]> = {
  Hafta: [
    { name: "Siz", kube: 120, me: true },
    { name: "[ISM 2]", kube: 95 },
    { name: "[ISM 3]", kube: 80 },
    { name: "[ISM 4]", kube: 60 },
  ],
  Oy: [
    { name: "[ISM 3]", kube: 320 },
    { name: "[ISM 2]", kube: 300 },
    { name: "[ISM 4]", kube: 280 },
    { name: "Siz", kube: 260, me: true },
  ],
};

/** The leaderboard, notifications and a settings save. */
export function ListDemos() {
  const [period, setPeriod] = useState<keyof typeof PERIODS>("Hafta");
  const [read, setRead] = useState(false);
  const [save, setSave] = useState<"idle" | "saving" | "saved">("idle");
  const rows = PERIODS[period]!;
  const columns: Column<Place>[] = [
    { key: "rank", header: "OʻRIN", cell: (row) => `#${rows.indexOf(row) + 1}` },
    { key: "name", header: "FOYDALANUVCHI", className: "font-medium text-fg" },
    {
      key: "kube",
      header: "KUBE",
      align: "right",
      cell: (row) => row.kube,
      className: "font-mono text-warning",
    },
  ];
  return (
    <>
      <Demo
        label="Leaderboard: rows rise in order, the learner's row lights up once, a new period slides the places"
        className="flex flex-col gap-3"
      >
        <div className="flex gap-2">
          {Object.keys(PERIODS).map((name) => (
            <Button
              key={name}
              variant={name === period ? "light" : "outline"}
              size="sm"
              onClick={() => setPeriod(name)}
            >
              {name}
            </Button>
          ))}
        </div>
        <FlipGroup watch={rows.map((row) => row.name).join(" ")} className="max-w-[560px]">
          <DataTable
            variant="leaderboard"
            caption="Reyting"
            columns={columns}
            rows={rows}
            rowKey={(row) => row.name}
            rowFlip={(row) => row.name}
            stagger="mount"
            minWidth={0}
            rowClassName={(row) => (row.me ? "bg-accent-soft *:motion-highlight" : undefined)}
          />
        </FlipGroup>
      </Demo>
      <Replay label="Notifications: unread ones slide in; marking them read fades the dots">
        <Card radius="xl" className="w-full max-w-[640px] overflow-hidden">
          <ul className="m-0 list-none p-0">
            {m.notifications.map((item, i) => {
              const unread = item.unread && !read;
              return (
                <NotificationItem
                  key={item.title}
                  title={item.title}
                  description={item.description}
                  date="[SANA]"
                  dateTone={i === 0 ? "green" : i === 1 ? "blue" : "muted"}
                  unread={unread}
                  unreadLabel="Oʻqilmagan"
                  className={item.unread ? "motion-shift-enter" : undefined}
                  style={
                    {
                      "--ks-shift": "16px",
                      "--ks-delay": `calc(${i} * var(--stagger))`,
                    } as CSSProperties
                  }
                />
              );
            })}
          </ul>
        </Card>
        <Button variant="outline" size="sm" onClick={() => setRead(!read)}>
          {read ? "Mark unread" : "Hammasini oʻqilgan deb belgilash"}
        </Button>
      </Replay>
      <Demo label="Settings: the save says so in place (✓ pops)">
        <Button
          size="md"
          loading={save === "saving"}
          onClick={() => {
            setSave("saving");
            setTimeout(() => setSave("saved"), 900);
          }}
        >
          Saqlash
        </Button>
        <SaveStatus
          saved={save === "saved"}
          savedLabel="Saqlandi"
          saving={save === "saving"}
          savingLabel="Saqlanmoqda…"
        />
      </Demo>
    </>
  );
}

type User = { name: string; email: string; open?: boolean };
const USERS: User[] = [
  { name: "[ISM FAMILIYA] 1", email: "namuna1@example.test" },
  { name: "[ISM FAMILIYA] 2", email: "namuna2@example.test" },
  { name: "[ISM FAMILIYA] 3", email: "namuna3@example.test", open: true },
  { name: "[ISM FAMILIYA] 4", email: "namuna4@example.test" },
];

/** The admin's table states and drag-and-drop reordering. */
export function AdminDemos() {
  const columns: Column<User>[] = [
    { key: "name", header: "FOYDALANUVCHI", className: "font-medium text-fg" },
    { key: "email", header: "EMAIL", className: "text-body" },
    {
      key: "actions",
      header: "Amallar",
      hideHeader: true,
      align: "right",
      cell: (row) => (
        <IconButton aria-label={`Amallar: ${row.name}`} aria-expanded={row.open ?? false}>
          •••
        </IconButton>
      ),
    },
  ];
  return (
    <>
      <Demo label="Table: row 2 under the pointer (forced), row 3 with its menu open; the header sticks to the top of the window">
        <div className="w-full">
          <DataTable
            caption="Foydalanuvchilar"
            columns={columns}
            rows={USERS}
            rowKey={(row) => row.name}
            rowClassName={(row) => (row === USERS[1] ? forced("hover") : undefined)}
          />
        </div>
      </Demo>
      <Matrix
        label="drag-item: resting and lifted (data-dragging)"
        states={["rest", "pressed"]}
        render={(state) => (
          <div
            className="border-line bg-base drag-item rounded-lg border px-4 py-3"
            data-dragging={state === "pressed" ? "" : undefined}
          >
            <span className="text-15 text-fg font-semibold">⋮⋮ 1. Kirish</span>
          </div>
        )}
      />
      <Demo
        label="Live: drag a row by «⋮⋮»; Esc puts it back; the others make room"
        className="flex flex-col gap-3"
      >
        <DragList />
      </Demo>
    </>
  );
}

/** The course editor's reordering, on its own: drag, drop, FLIP. */
function DragList() {
  const [items, setItems] = useState([
    "1. Kirish",
    "2. securityContext",
    "3. Pod Security Admission",
  ]);
  const list = useRef<HTMLDivElement>(null);
  const flip = useRef(createFlip({ items: ":scope > [data-flip]" }));
  const dropped = useRef<Map<string, Box> | undefined>(undefined);
  const order = items.join("|");
  useLayoutEffect(() => {
    if (!list.current) return;
    releaseDrag(list.current);
    flip.current(list.current, dropped.current);
    dropped.current = undefined;
  }, [order]);
  return (
    <div ref={list} className="flex max-w-[480px] flex-col gap-3.5">
      {items.map((item, i) => (
        <div
          key={item}
          data-flip={item}
          className="border-line bg-base drag-item flex items-center gap-2 rounded-lg border p-3.5"
        >
          <button
            type="button"
            aria-label={`Surish: ${item}`}
            className="text-subtle cursor-grab touch-none px-1"
            onPointerDown={(event) =>
              startDragReorder(event, {
                onDrop: (from, to, seen) => {
                  dropped.current = seen;
                  const next = [...items];
                  const [moved] = next.splice(from, 1);
                  next.splice(to, 0, moved!);
                  setItems(next);
                },
              })
            }
          >
            ⋮⋮
          </button>
          <span className="text-15 text-fg font-semibold">
            {item} <span className="text-13 text-subtle font-normal">({i + 1})</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The 404 page's terminal, floating as it does there. */
export function NotFoundDemo() {
  return (
    <Demo label="NotFound: the terminal floats (reduced: still)">
      <TerminalOutput
        size="lg"
        className="rounded-card border-line bg-code motion-float box-content max-w-[480px] min-w-0 border p-6"
      >
        <Prompt>$</Prompt> kubectl get page /siz-qidirgan-sahifa{"\n"}
        <Warn>Error from server (NotFound):</Warn>
        {"\n"}
        <Warn>{'pages "siz-qidirgan-sahifa" not found'}</Warn>
        {"\n\n"}
        <Prompt>$</Prompt> kubectl get page / <Comment># bosh sahifa</Comment>
        {"\n"}
        <Good>{"NAME   STATUS   AGE"}</Good>
        {"\n"}
        <Good>{"home   Ready    ∞"}</Good>
      </TerminalOutput>
    </Demo>
  );
}

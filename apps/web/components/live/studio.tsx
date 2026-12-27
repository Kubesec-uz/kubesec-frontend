"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatClock } from "@kubesec/api-client/format";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Select,
  StatTile,
  Switch,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import type { ActionFailure } from "@kubesec/api-client/result";
import { useProblemText } from "@/components/form-error";
import { Link } from "@/i18n/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useLiveChat } from "@/components/live/use-live-chat";
import {
  endLesson,
  joinInfo,
  revealStreamKey,
  setQuestionStatus,
  startLesson,
  updateSettings,
} from "@/lib/actions/live";
import { CONTENT_LANG } from "@/lib/content-lang";
import { phaseOf } from "@/lib/live";
import { routes } from "@/lib/routes";

/** LiveStudio.dc.html: the teacher's controls for one lesson. */
export function Studio({
  studio,
  questions,
  serverNow,
  video,
}: {
  serverNow: number;
  /** The card of the lesson's YouTube video; it arrives after the page. */
  video: ReactNode;
  studio: Schemas["LiveStudio"];
  questions: Schemas["ChatQuestion"][];
}) {
  const t = useTranslations("studio");
  const { lesson } = studio;
  const chatEnabled = lesson.state === "live" || lesson.state === "scheduled";
  const { chat, setLesson } = useLiveChat({
    lessonId: lesson.id,
    state: lesson.state,
    history: [],
    enabled: chatEnabled,
  });
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (task: () => Promise<{ ok: boolean }>) =>
    start(async () => setFailed((await task()).ok ? null : t("failed")));
  const state = chat.lesson;
  const phase = phaseOf({ state, startsAt: lesson.startsAt }, now);
  const live = state === "live";
  const over = state === "ended" || state === "recording_ready" || state === "cancelled";
  const startedAt = lesson.startedAt ? Date.parse(lesson.startedAt) : null;
  const seconds =
    live && startedAt
      ? Math.max(0, Math.floor((now - startedAt) / 1000))
      : studio.stats.durationSec;
  // Live questions replace the page's list once the socket has told the current ones.
  const moderated = chat.connection === "open" ? chat.questions : questions;
  const pendingQuestions = moderated.filter(({ status }) => status === "pending");

  return (
    <div
      data-chat={chatEnabled ? chat.connection : undefined}
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Card tone="surface" className="flex flex-col gap-3.5 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              tone={live ? "danger" : over ? "muted" : "warning"}
              variant={live ? "solid" : "soft"}
            >
              {live
                ? t("status.live")
                : over
                  ? t("status.over")
                  : phase === "waiting"
                    ? t("status.waitingSignal")
                    : t("status.scheduled")}
            </Badge>
            <span className="text-13 text-muted">
              {live ? t("signalOn") : over ? t("over") : t("signalWaiting")}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              size="md"
              disabled={live || over}
              loading={pending && !live}
              onClick={() =>
                run(async () => {
                  const result = await startLesson(lesson.id);
                  if (result.ok) setLesson("live");
                  return result;
                })
              }
            >
              {t("start")}
            </Button>
            <EndButton
              disabled={!live}
              pending={pending}
              recordingShown={lesson.recordingExpected}
              onEnd={() =>
                run(async () => {
                  const result = await endLesson(lesson.id);
                  if (result.ok) setLesson("ended");
                  return result;
                })
              }
            />
            <Button asChild variant="outline" size="md">
              <Link href={routes.liveLesson(lesson.id)}>{t("viewAsStudent")}</Link>
            </Button>
          </div>
          {failed ? (
            <p role="alert" className="text-14 text-warning m-0">
              {failed}
            </p>
          ) : null}
        </Card>

        {lesson.provider === "youtube" && studio.ingest ? (
          <Ingest
            lessonId={lesson.id}
            ingest={studio.ingest}
            disabled={over}
            planned={state === "scheduled"}
          />
        ) : (
          <BbbModerator lessonId={lesson.id} />
        )}

        <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
          <section aria-labelledby="moderation-title">
            <h2 id="moderation-title" className="font-heading text-18 text-fg m-0 font-bold">
              {t("unapproved")} <span className="text-muted">({pendingQuestions.length})</span>
            </h2>
            {pendingQuestions.length === 0 ? (
              <p className="text-14 text-muted m-0">{t("noPending")}</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {pendingQuestions.map((question) => (
                  <li
                    key={question.id}
                    className="border-line-strong bg-card flex flex-wrap items-center gap-3 rounded-md border p-3"
                  >
                    <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                      <span lang={CONTENT_LANG} className="text-14 text-fg break-words">
                        {question.text}
                      </span>
                      <span className="text-12 text-subtle">
                        <span lang={CONTENT_LANG}>{question.author.name}</span> · ▲ {question.votes}
                      </span>
                    </div>
                    <Button
                      size="compact"
                      onClick={() =>
                        run(() => setQuestionStatus(lesson.id, question.id, "approved"))
                      }
                    >
                      {t("approve")}
                    </Button>
                    <Button
                      variant="outline"
                      size="compact"
                      onClick={() => run(() => setQuestionStatus(lesson.id, question.id, "hidden"))}
                    >
                      {t("hide")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Card>
      </div>

      <aside aria-label={t("side")} className="flex min-w-0 flex-col gap-5">
        <Settings lesson={lesson} disabled={over} />
        {video}
        <section aria-labelledby="stats-title" className="flex flex-col gap-3">
          <h2 id="stats-title" className="font-heading text-18 text-fg m-0 font-bold">
            {t("stats.title")}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              size="md"
              label={t("stats.viewers")}
              value={chat.viewers ?? lesson.viewers ?? studio.stats.viewers}
            />
            <StatTile
              size="md"
              label={t("stats.peak")}
              value={Math.max(studio.stats.peakViewers, chat.viewers ?? 0)}
            />
            <StatTile size="md" label={t("stats.duration")} value={formatClock(seconds)} />
            <StatTile
              size="md"
              label={t("stats.questions")}
              value={Math.max(studio.stats.questions, moderated.length)}
            />
          </div>
        </section>
      </aside>
    </div>
  );
}

function EndButton({
  disabled,
  pending,
  recordingShown,
  onEnd,
}: {
  disabled: boolean;
  pending: boolean;
  /** Whether students can watch the recording after the lesson. */
  recordingShown: boolean;
  onEnd: () => void;
}) {
  const t = useTranslations("studio");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger-outline" size="md" disabled={disabled} onClick={() => setOpen(true)}>
        {t("end")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{t("endTitle")}</DialogTitle>
          <DialogDescription>{t(recordingShown ? "endText" : "endTextHidden")}</DialogDescription>
          <div className="flex flex-wrap justify-end gap-2.5">
            <DialogClose asChild>
              <Button variant="outline" size="md">
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button
              variant="danger-solid"
              size="md"
              loading={pending}
              onClick={() => {
                setOpen(false);
                onEnd();
              }}
            >
              {t("end")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * The RTMPS address and the stream key of a YouTube lesson. The key is fetched on demand, held
 * in this component's state only (never in the page, storage or a URL) and dropped when hidden
 * or when the page is left.
 */
function Ingest({
  lessonId,
  ingest,
  disabled,
  planned,
}: {
  lessonId: string;
  ingest: NonNullable<Schemas["LiveStudio"]["ingest"]>;
  disabled: boolean;
  planned: boolean;
}) {
  const t = useTranslations("studio.ingest");
  const [key, setKey] = useState<string | null>(null);
  const [failed, setFailed] = useState<ActionFailure | null>(null);
  const problemText = useProblemText();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const open = ingest.keyAvailable;

  useEffect(() => () => setKey(null), []);

  const fetchKey = (rotate: boolean) =>
    start(async () => {
      const result = await revealStreamKey(lessonId, rotate);
      setFailed(result.ok ? null : result);
      if (result.ok) setKey(result.data.streamKey);
    });
  // The API refuses the key of a video that is not unlisted (backend D-270). Saving a planned
  // lesson, changed or not, puts its video right.
  const wrongPrivacy = failed?.code === "video-not-unlisted";
  const repair = () =>
    start(async () => {
      const saved = await updateSettings(lessonId, {});
      if (saved.ok) fetchKey(false);
      else setFailed(saved);
    });

  return (
    <Card tone="surface" asChild className="flex flex-col gap-4 p-5">
      <section aria-labelledby="ingest-title">
        <h2 id="ingest-title" className="font-heading text-18 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        <div className="flex flex-col gap-1.5">
          <span className="text-12 text-subtle">{t("server")}</span>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <code
              data-testid="ingest-server"
              className="text-14 text-fg min-w-0 font-mono break-all"
            >
              {ingest.serverUrl}
            </code>
            <CopyButton
              text={ingest.serverUrl}
              label={t("copy")}
              copiedLabel={t("copied")}
              size="compact"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-12 text-subtle">{t("key")}</span>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <code
              data-testid="stream-key"
              data-private
              className="text-14 text-fg min-w-0 font-mono break-all"
            >
              {key ?? "••••••••••••••••••••••••"}
            </code>
            {key ? (
              <CopyButton text={key} label={t("copy")} copiedLabel={t("copied")} size="compact" />
            ) : null}
          </div>
          {open ? (
            <div className="flex flex-wrap gap-2.5">
              {key ? (
                <Button variant="outline" size="compact" onClick={() => setKey(null)}>
                  {t("hide")}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="compact"
                  loading={pending}
                  disabled={disabled}
                  onClick={() => fetchKey(false)}
                >
                  {t("show")}
                </Button>
              )}
              <Button
                variant="outline"
                size="compact"
                disabled={disabled || pending}
                onClick={() => setConfirm(true)}
              >
                {t("rotate")}
              </Button>
            </div>
          ) : (
            <p className="text-13 text-muted m-0">{t("notYet")}</p>
          )}
          {failed ? (
            <p role="alert" className="text-13 text-warning m-0">
              {wrongPrivacy ? problemText(failed) : t("failed")}
            </p>
          ) : null}
          {wrongPrivacy && planned ? (
            <Button size="compact" className="self-start" loading={pending} onClick={repair}>
              {t("repair")}
            </Button>
          ) : null}
        </div>
        <p className="text-13 text-warning m-0">{t("warning")}</p>
        <Dialog open={confirm} onOpenChange={setConfirm}>
          <DialogContent>
            <DialogTitle>{t("rotateTitle")}</DialogTitle>
            <DialogDescription>{t("rotateText")}</DialogDescription>
            <div className="flex flex-wrap justify-end gap-2.5">
              <DialogClose asChild>
                <Button variant="outline" size="md">
                  {t("cancel")}
                </Button>
              </DialogClose>
              <Button
                variant="danger-solid"
                size="md"
                onClick={() => {
                  setConfirm(false);
                  fetchKey(true);
                }}
              >
                {t("rotate")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        <h3 className="font-heading text-16 text-fg m-0 font-bold">{t("steps.title")}</h3>
        <ol className="text-14 text-body m-0 flex list-none flex-col gap-2.5 p-0">
          {(["one", "two", "three", "four"] as const).map((step, i) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden="true"
                className="border-line-strong text-12 flex size-6 shrink-0 items-center justify-center rounded-full border"
              >
                {i + 1}
              </span>
              <span className="flex flex-col">
                <b className="text-fg font-medium">{t(`steps.${step}`)}</b>
                <span className="text-13 text-muted">{t(`steps.${step}Text`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </Card>
  );
}

/** BigBlueButton lessons need no stream key: the teacher joins the room as its moderator. */
function BbbModerator({ lessonId }: { lessonId: string }) {
  const t = useTranslations("studio.bbb");
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <Card tone="surface" asChild className="flex flex-col gap-3 p-5">
      <section aria-labelledby="bbb-title">
        <h2 id="bbb-title" className="font-heading text-18 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        <p className="text-14 text-muted m-0">{t("text")}</p>
        <Button
          size="md"
          loading={pending}
          className="self-start"
          onClick={() =>
            start(async () => {
              const result = await joinInfo(lessonId);
              setFailed(!result.ok);
              if (result.ok) window.location.assign(result.data.url);
            })
          }
        >
          {t("join")}
        </Button>
        {failed ? (
          <p role="alert" className="text-13 text-warning m-0">
            {t("failed")}
          </p>
        ) : null}
      </section>
    </Card>
  );
}

/** Efir sozlamalari: recording, chat, question moderation and who may watch. */
function Settings({ lesson, disabled }: { lesson: Schemas["LiveLesson"]; disabled: boolean }) {
  const t = useTranslations("studio.settings");
  const [values, setValues] = useState({
    record: lesson.record,
    chat: lesson.chat,
    moderateQuestions: lesson.moderateQuestions,
    access: lesson.access,
  });
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const change = (patch: Partial<typeof values>) =>
    start(async () => {
      const result = await updateSettings(lesson.id, patch);
      setFailed(!result.ok);
      if (result.ok) setValues((current) => ({ ...current, ...patch }));
    });
  const shown = lesson.videoAfterLesson?.effective !== "private";
  const rows = [
    ["record", t("record"), t(shown ? "recordText" : "recordTextHidden")],
    ["chat", t("chat"), null],
    ["moderateQuestions", t("moderate"), t("moderateText")],
  ] as const;
  return (
    <Card tone="surface" asChild className="flex flex-col gap-3.5 p-5">
      <section aria-labelledby="settings-title">
        <h2 id="settings-title" className="font-heading text-18 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        {rows.map(([key, label, text]) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <span className="flex flex-col">
              <span id={`setting-${key}`} className="text-15 text-fg">
                {label}
              </span>
              {text ? <span className="text-12 text-subtle">{text}</span> : null}
            </span>
            <Switch
              aria-labelledby={`setting-${key}`}
              checked={values[key]}
              disabled={disabled || pending}
              onCheckedChange={(checked) => change({ [key]: checked })}
            />
          </div>
        ))}
        <label className="text-14 text-body flex flex-col gap-2">
          {t("access")}
          <Select
            value={values.access}
            disabled={disabled || pending}
            onChange={(event) => change({ access: event.target.value as typeof values.access })}
          >
            <option value="class">{t("accessClass")}</option>
            <option value="signed_in">{t("accessSignedIn")}</option>
            <option value="public">{t("accessPublic")}</option>
          </Select>
        </label>
        {failed ? (
          <p role="alert" className="text-13 text-warning m-0">
            {t("failed")}
          </p>
        ) : null}
      </section>
    </Card>
  );
}

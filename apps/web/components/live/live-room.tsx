"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatClock } from "@kubesec/api-client/format";
import { Badge, Button, Spinner } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEffect, useState, useTransition } from "react";
import { ChatPanel } from "@/components/live/chat-panel";
import { ReminderButton } from "@/components/live/reminder-button";
import { useLiveChat } from "@/components/live/use-live-chat";
import { joinInfo, recordingInfo } from "@/lib/actions/live";
import type { ChatMessage } from "@/lib/chat";
import { phaseOf, recordingEmbed, secondsUntil, type JoinError, type Phase } from "@/lib/live";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import { loginHref, routes } from "@/lib/routes";

/** Ticks every second from `start`, the server's clock: the first render is the same on both sides. */
const useNow = (start: number, every = 1000) => {
  const [now, setNow] = useState(start);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
};

/** The player area and the chat of one lesson, in every state of the LiveStates board. */
export function LiveRoom({
  lesson,
  history,
  signedIn,
  join,
  joinError = null,
  serverNow,
}: {
  lesson: Schemas["LiveLesson"];
  serverNow: number;
  history: ChatMessage[];
  signedIn: boolean;
  join: Schemas["LiveJoin"] | null;
  /** Why the last join link sent the browser back here. */
  joinError?: JoinError | null;
}) {
  const t = useTranslations("live.room");
  const f = useFormat();
  const now = useNow(serverNow);
  const { viewer } = lesson;
  const chatEnabled = viewer.canWatch && lesson.chat && lesson.state !== "cancelled";
  const { chat, post, vote, dismissError } = useLiveChat({
    lessonId: lesson.id,
    state: lesson.state,
    history,
    enabled: chatEnabled,
  });
  const phase = phaseOf({ state: chat.lesson, startsAt: lesson.startsAt }, now);
  const live = phase === "live";

  return (
    <div
      data-chat={chatEnabled ? chat.connection : undefined}
      className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <div className="rounded-card border-line-strong relative flex aspect-video w-full flex-col overflow-hidden border bg-black">
          {viewer.canWatch ? (
            <Stage
              lesson={lesson}
              phase={phase}
              now={now}
              join={join}
              joinError={joinError}
              signedIn={signedIn}
              reconnecting={chat.connection === "reconnecting" && live}
            />
          ) : (
            <Denied lesson={lesson} />
          )}
          {live ? (
            <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-3">
              <Badge tone="danger" variant="solid">
                {t("live")}
              </Badge>
              {chat.viewers !== null ? (
                <span className="text-13 text-fg">{t("viewers", { n: chat.viewers })}</span>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            {lesson.className ? (
              <span lang={CONTENT_LANG} className="text-13 text-accent-hover">
                {lesson.className}
              </span>
            ) : null}
            <h1 lang={CONTENT_LANG} className="font-heading text-28 text-fg m-0 font-bold">
              {lesson.title}
            </h1>
            <p className="text-14 text-muted m-0">
              <span lang={CONTENT_LANG}>{lesson.teacherName}</span>
              {lesson.startedAt ? ` · ${t("startedAt", { time: f.time(lesson.startedAt) })}` : ""}
            </p>
            {lesson.description ? (
              <p lang={CONTENT_LANG} className="text-14 text-body m-0">
                {lesson.description}
              </p>
            ) : null}
          </div>
          {phase === "scheduled" && viewer.canWatch ? (
            <ReminderButton
              lessonId={lesson.id}
              initial={viewer.reminder}
              signedIn={signedIn}
              next={routes.liveLesson(lesson.id)}
            />
          ) : null}
        </div>
        {live && lesson.record ? (
          <p
            role="note"
            className="rounded-card border-line-accent bg-accent-soft text-14 text-body m-0 border px-4 py-3"
          >
            {t(lesson.recordingExpected ? "recording" : "recordingHidden")}
          </p>
        ) : null}
      </div>
      {viewer.canWatch && lesson.chat ? (
        <ChatPanel
          lessonId={lesson.id}
          chat={chat}
          signedIn={signedIn}
          post={post}
          vote={vote}
          dismissError={dismissError}
        />
      ) : null}
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-body flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      {children}
    </div>
  );
}

function Stage({
  lesson,
  phase,
  now,
  join,
  joinError,
  signedIn,
  reconnecting,
}: {
  lesson: Schemas["LiveLesson"];
  phase: Phase;
  now: number;
  join: Schemas["LiveJoin"] | null;
  joinError: JoinError | null;
  signedIn: boolean;
  reconnecting: boolean;
}) {
  const t = useTranslations("live.room");
  const f = useFormat();
  switch (phase) {
    case "scheduled":
      return (
        <Center>
          <p className="text-14 text-muted m-0">{t("startsIn")}</p>
          <p
            role="timer"
            aria-label={t("startsIn")}
            className="font-heading text-40 text-fg m-0 font-bold tabular-nums"
          >
            {formatClock(secondsUntil(lesson.startsAt, now))}
          </p>
          <p className="text-13 text-subtle m-0">
            {t("scheduledAt", { time: f.time(lesson.startsAt) })}
          </p>
          <ReminderButton
            lessonId={lesson.id}
            initial={lesson.viewer.reminder}
            signedIn={signedIn}
            next={routes.liveLesson(lesson.id)}
          />
        </Center>
      );
    case "waiting":
      return (
        <Center>
          <Spinner />
          <p role="status" className="font-heading text-20 text-fg m-0 font-bold">
            {t("waiting")}
          </p>
          <p className="text-14 text-muted m-0">{t("waitingText")}</p>
        </Center>
      );
    case "live":
      return (
        <Player lesson={lesson} join={join} joinError={joinError} reconnecting={reconnecting} />
      );
    case "preparing":
      return (
        <Center>
          <p className="font-heading text-24 text-fg m-0 font-bold">{t("ended")}</p>
          <p role="status" className="text-14 text-muted m-0">
            {lesson.recordingExpected ? t("preparing", { n: 10 }) : t("noRecording")}
          </p>
          <Button asChild variant="outline" size="compact">
            <Link href={lesson.classId ? routes.classPage(lesson.classId) : routes.classes}>
              {t("homework")}
            </Link>
          </Button>
        </Center>
      );
    case "recording":
      return <Recording lesson={lesson} />;
    case "cancelled":
      return (
        <Center>
          <p className="font-heading text-24 text-fg m-0 font-bold">{t("cancelled")}</p>
          <Button asChild variant="outline" size="compact">
            <Link href={routes.live}>{t("toSchedule")}</Link>
          </Button>
        </Center>
      );
  }
}

/**
 * YouTube: an embedded player. BigBlueButton: a button that asks for a single-use link (60 s)
 * and opens it at once; a link that could not be used comes back here with `joinError`.
 */
function Player({
  lesson,
  join,
  joinError,
  reconnecting,
}: {
  lesson: Schemas["LiveLesson"];
  join: Schemas["LiveJoin"] | null;
  joinError: JoinError | null;
  reconnecting: boolean;
}) {
  const t = useTranslations("live.room");
  const [info, setInfo] = useState(join);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState(joinError);
  const [pending, start] = useTransition();
  const open = (then: (value: Schemas["LiveJoin"]) => void) =>
    start(async () => {
      setNotice(null);
      const result = await joinInfo(lesson.id);
      setFailed(!result.ok);
      if (result.ok) then(result.data);
    });

  // The lesson went on air while the page was open: ask how to watch it.
  useEffect(() => {
    if (!info && lesson.provider === "youtube") open(setInfo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (lesson.provider === "bbb" || info?.kind === "redirect") {
    const message = failed ? t("failed") : notice ? t(`joinError.${notice}`) : null;
    return (
      <Center>
        <p className="text-14 text-muted m-0">{t("bbb")}</p>
        <Button loading={pending} onClick={() => open(({ url }) => window.location.assign(url))}>
          {t("joinRoom")}
        </Button>
        {message ? (
          <p role="alert" className="text-13 text-warning m-0">
            {message}
          </p>
        ) : null}
      </Center>
    );
  }
  return (
    <>
      {info ? (
        <iframe
          title={lesson.title}
          lang={CONTENT_LANG}
          src={info.url}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <Center>{failed ? <p role="alert">{t("failed")}</p> : <Spinner />}</Center>
      )}
      {reconnecting ? (
        <div
          role="status"
          className="bg-overlay-scrim text-14 text-fg absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 p-3"
        >
          <Spinner /> {t("reconnecting")}
        </div>
      ) : null}
    </>
  );
}

function Recording({ lesson }: { lesson: Schemas["LiveLesson"] }) {
  const t = useTranslations("live.room");
  const [url, setUrl] = useState(lesson.recordingUrl ?? null);
  useEffect(() => {
    if (url) return;
    void recordingInfo(lesson.id).then((result) => result.ok && setUrl(result.data.url ?? null));
  }, [lesson.id, url]);
  const embed = recordingEmbed(url);
  if (embed) {
    return (
      <iframe
        title={lesson.title}
        lang={CONTENT_LANG}
        src={embed}
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="absolute inset-0 size-full border-0"
      />
    );
  }
  return (
    <Center>
      <p className="font-heading text-24 text-fg m-0 font-bold">{t("recordingReady")}</p>
      {url ? (
        <Button asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            {t("watchRecording")}
          </a>
        </Button>
      ) : (
        <Spinner />
      )}
    </Center>
  );
}

/** The LiveStates board's last row: a lesson for the class only (or for signed-in users). */
function Denied({ lesson }: { lesson: Schemas["LiveLesson"] }) {
  const t = useTranslations("live.room");
  const { denial } = lesson.viewer;
  return (
    <Center>
      <p className="font-heading text-24 text-fg m-0 font-bold">
        {denial === "sign_in" ? t("signInOnly") : t("classOnly")}
      </p>
      <p className="text-14 text-muted m-0">
        {denial === "sign_in" ? t("signInOnlyText") : t("classOnlyText")}
      </p>
      <Button asChild>
        <Link
          href={denial === "sign_in" ? loginHref(routes.liveLesson(lesson.id)) : routes.classes}
        >
          {denial === "sign_in" ? t("signIn") : t("joinClass")}
        </Link>
      </Button>
    </Center>
  );
}

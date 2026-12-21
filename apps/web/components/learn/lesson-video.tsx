"use client";

import { formatClock } from "@kubesec/api-client/format";
import { VideoPlayer } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { completeLesson, saveVideoProgress } from "@/lib/actions/learning";
import { CONTENT_LANG, type ContentLang } from "@/lib/content-lang";

/** The position is saved after this many seconds of playback. */
const SAVE_EVERY = 15;

/** The lesson's player: continues where the learner stopped and completes the lesson at the end. */
export function LessonVideo({
  src,
  courseSlug,
  lessonId,
  done,
  title,
  lang = CONTENT_LANG,
  durationSeconds,
  positionSeconds,
}: {
  src?: string;
  courseSlug: string;
  lessonId: string;
  done: boolean;
  title: string;
  /** The language of the lesson's title. */
  lang?: ContentLang;
  durationSeconds: number;
  /** Where the learner stopped last time. */
  positionSeconds: number;
}) {
  const t = useTranslations("lesson");
  const played = useRef({
    last: positionSeconds,
    watched: positionSeconds,
    saved: positionSeconds,
  });

  const onTime = (seconds: number) => {
    const now = played.current;
    const step = seconds - now.last;
    now.last = seconds;
    // Seeking is not watching.
    if (step > 0 && step < 2) now.watched += step;
    if (Math.abs(now.watched - now.saved) < SAVE_EVERY) return;
    now.saved = now.watched;
    void saveVideoProgress(lessonId, {
      positionSeconds: Math.floor(seconds),
      secondsWatched: Math.floor(now.watched),
    });
  };

  return (
    <>
      <VideoPlayer
        src={src}
        title={<span lang={lang}>{title}</span>}
        startAt={positionSeconds}
        onTime={onTime}
        onEnded={() => {
          if (!done) void completeLesson(courseSlug, lessonId);
        }}
        placeholder={{
          position: formatClock(positionSeconds),
          duration: formatClock(durationSeconds),
          progress: durationSeconds ? (positionSeconds / durationSeconds) * 100 : 0,
        }}
        labels={{
          play: t("player.play"),
          pause: t("player.pause"),
          progress: t("player.progress"),
          speed: t("player.speed"),
          captions: t("player.captions"),
          fullscreen: t("player.fullscreen"),
        }}
      />
      {src ? null : <p className="text-14 text-subtle m-0">{t("noVideo")}</p>}
    </>
  );
}

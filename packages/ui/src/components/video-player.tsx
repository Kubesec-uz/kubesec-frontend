"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

const SPEEDS = [1, 1.25, 1.5, 2];

function clock(seconds: number) {
  if (!Number.isFinite(seconds)) return "00:00";
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export type VideoPlayerLabels = {
  play: string;
  pause: string;
  progress: string;
  speed: string;
  captions: string;
  fullscreen: string;
};

/**
 * Lesson video (Lesson.dc.html): 16:9 gradient poster with the title, and a control bar.
 * With `src` (an HLS playlist) the video plays through hls.js, or natively where the browser
 * supports HLS; hls.js is loaded only then. Nothing of the video itself loads until it is
 * played (preload none; hls.js fetches only the playlist): the segments are megabytes, and on a
 * phone they used to take the bandwidth the page needs. Until then the bar shows `placeholder`,
 * the lesson's saved position. Without `src` (mock data) the poster and the design's static
 * control state are shown and the controls are disabled.
 */
export function VideoPlayer({
  src,
  title,
  labels,
  placeholder,
  captions,
  startAt = 0,
  onTime,
  onEnded,
  className,
}: {
  src?: string | null;
  /** Where playback starts, in seconds. */
  startAt?: number;
  /** Called about four times a second while playing. */
  onTime?: (seconds: number) => void;
  onEnded?: () => void;
  /** WebVTT captions for the CC button. */
  captions?: { src: string; lang: string; label: string };
  /** Shown on the poster until playback starts. */
  title: ReactNode;
  labels: VideoPlayerLabels;
  /** Position, duration text and progress (0–100) shown until the video has loaded, or always without a source. */
  placeholder: { position: string; duration: string; progress: number };
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState({ current: 0, duration: Number.NaN });
  const [speed, setSpeed] = useState(0);
  const [showCaptions, setShowCaptions] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!src || !el) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    if (el.canPlayType("application/vnd.apple.mpegurl")) {
      el.src = src;
    } else {
      void import("hls.js").then(({ default: Hls }) => {
        if (cancelled || !Hls.isSupported()) return;
        const hls = new Hls({ autoStartLoad: false });
        hls.loadSource(src);
        hls.attachMedia(el);
        // From the start, as with autoStartLoad; onLoadedMetadata then goes to `startAt`.
        const start = () => hls.startLoad();
        el.addEventListener("play", start, { once: true });
        destroy = () => {
          el.removeEventListener("play", start);
          hls.destroy();
        };
      });
    }
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [src]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    for (const track of Array.from(el.textTracks)) track.mode = showCaptions ? "showing" : "hidden";
  }, [showCaptions]);

  const live = Boolean(src);
  const loaded = live && Number.isFinite(time.duration);
  const progress = loaded
    ? time.duration > 0
      ? (time.current / time.duration) * 100
      : 0
    : placeholder.progress;

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };

  const nextSpeed = () => {
    const next = (speed + 1) % SPEEDS.length;
    setSpeed(next);
    if (video.current) video.current.playbackRate = SPEEDS[next]!;
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen();
  };

  const control =
    "touch-target font-mono text-12 text-body hover:text-fg disabled:cursor-default disabled:hover:text-body";

  return (
    <div
      ref={frame}
      className={cn(
        "bg-gradient-lesson-poster relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg",
        className,
      )}
    >
      <video
        ref={video}
        playsInline
        preload="none"
        className={cn("bg-base absolute inset-0 size-full", started ? "" : "invisible")}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          // At the very end playback would stop at once: start over instead.
          if (startAt > 0 && startAt < el.duration - 1) el.currentTime = startAt;
        }}
        onTimeUpdate={(e) => {
          const { currentTime: current, duration } = e.currentTarget;
          setTime({ current, duration });
          if (!e.currentTarget.paused) onTime?.(current);
        }}
        onDurationChange={(e) => {
          // Read now: React clears `currentTarget` before a queued updater runs.
          const duration = e.currentTarget.duration;
          setTime((t) => ({ ...t, duration }));
        }}
      >
        <track
          kind="captions"
          src={captions?.src}
          srcLang={captions?.lang}
          label={captions?.label}
        />
      </video>
      {started ? null : (
        <span className="font-heading text-40 text-fg max-sm:text-24 relative px-6 text-center font-bold">
          {title}
        </span>
      )}
      <div className="bg-overlay-player rounded-input absolute inset-x-3.5 bottom-3 flex items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={toggle}
          disabled={!live}
          aria-label={playing ? labels.pause : labels.play}
          className="bg-fg size-9 shrink-0 rounded-sm text-base disabled:cursor-default"
        >
          <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
        </button>
        <div
          role="progressbar"
          aria-label={labels.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="bg-line-strong rounded-pill h-1 flex-1"
        >
          <div className="bg-accent rounded-pill h-full" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-12 text-body font-mono whitespace-nowrap">
          {loaded
            ? `${clock(time.current)} / ${clock(time.duration)}`
            : `${placeholder.position} / ${placeholder.duration}`}
        </span>
        <span className="flex items-center whitespace-nowrap">
          <button
            type="button"
            onClick={nextSpeed}
            disabled={!live}
            // The name keeps the visible text (WCAG 2.5.3 label in name).
            aria-label={`${labels.speed} ${SPEEDS[speed]}x`}
            className={control}
          >
            {`${SPEEDS[speed]}x`}
          </button>
          <span aria-hidden="true" className="text-12 text-body font-mono whitespace-pre">
            {" · "}
          </span>
          <button
            type="button"
            onClick={() => setShowCaptions((on) => !on)}
            disabled={!live}
            aria-label={`${labels.captions} CC`}
            aria-pressed={showCaptions}
            className={control}
          >
            CC
          </button>
          <span aria-hidden="true" className="text-12 text-body font-mono whitespace-pre">
            {" · "}
          </span>
          <button
            type="button"
            onClick={fullscreen}
            disabled={!live}
            aria-label={labels.fullscreen}
            className={control}
          >
            ⛶
          </button>
        </span>
      </div>
    </div>
  );
}

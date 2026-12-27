"use client";

import type { Schemas } from "@kubesec/api-client";
import { Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { VideoControls } from "@/components/live/video-controls";
import { useRouter } from "@/i18n/navigation";
import { chooseVideo, hideVideo } from "@/lib/actions/live";
import { useFormat } from "@/lib/format";

/** How soon the studio looks again while the server makes a change (its worker runs every 15 s). */
const LOOK_AGAIN_MS = 6_000;

/** The studio's card for the lesson's YouTube video. */
export function LessonVideo({
  lessonId,
  state,
  video,
}: {
  lessonId: string;
  state: Schemas["LectureState"];
  video: Schemas["LiveVideo"];
}) {
  const t = useTranslations("liveVideo");
  const f = useFormat();
  const router = useRouter();
  // Only the first attempt: a later one is minutes or hours away, and its time is on the card.
  const soon = video.change?.state === "pending" && video.change.attempts === 0;
  useEffect(() => {
    if (!soon) return;
    const timer = setTimeout(() => router.refresh(), LOOK_AGAIN_MS);
    return () => clearTimeout(timer);
  }, [soon, video, router]);
  return (
    <Card tone="surface" asChild className="flex flex-col gap-4 p-5">
      <section aria-labelledby="video-title">
        <h2 id="video-title" className="font-heading text-18 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        <VideoControls
          video={video}
          cancelled={state === "cancelled"}
          formatTime={f.dateTime}
          choose={(after) => chooseVideo(lessonId, after)}
          hide={(confirmLive) => hideVideo(lessonId, confirmLive)}
        />
      </section>
    </Card>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { SOURCE_LANG } from "@/components/content";
import { FormError } from "@/components/form-error";
import { VideoControls } from "@/components/live/video-controls";
import { chooseLiveVideo, hideLiveVideo, liveVideo } from "@/lib/actions/live";
import { formatsFor } from "@/lib/format";

type Video = Schemas["LiveVideo"];

/** One lesson's YouTube video: asked from YouTube when the dialog opens. */
export function VideoDialog({
  lesson,
}: {
  lesson: Pick<Schemas["AdminLiveLesson"], "id" | "title" | "state">;
}) {
  const t = useTranslations("live");
  const f = formatsFor(useLocale());
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<ActionResult<Video> | null>(null);
  const [, start] = useTransition();
  /** Every change answers with the video as it is now. */
  const shown = (result: ActionResult<Video>) => {
    if (result.ok) setAnswer(result);
    return result;
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setAnswer(null);
        if (next) {
          start(async () => {
            const result = await liveVideo(lesson.id);
            start(() => setAnswer(result));
          });
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="compact">
          {t("video")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t("manageVideo")}</DialogTitle>
        <DialogDescription lang={SOURCE_LANG}>{lesson.title}</DialogDescription>
        {answer?.ok ? (
          <VideoControls
            video={answer.data}
            cancelled={lesson.state === "cancelled"}
            formatTime={f.dateTime}
            choose={async (after) => shown(await chooseLiveVideo(lesson.id, after))}
            hide={async (confirmLive) => shown(await hideLiveVideo(lesson.id, confirmLive))}
          />
        ) : answer ? (
          <FormError result={answer} />
        ) : (
          <p role="status" className="text-14 text-muted m-0">
            {t("videoLoading")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

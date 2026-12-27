"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { AfterLessonField } from "@/components/live/after-lesson";

type Video = Schemas["LiveVideo"];
type After = Schemas["VideoAfterLesson"];

const TONE = { private: "muted", unlisted: "blue", public: "danger" } as const satisfies Record<
  Schemas["VideoPrivacy"],
  string
>;

/**
 * A lesson's YouTube video (D-19.86): its privacy as YouTube says it now, what it becomes after
 * the lesson and why, and "Hide on YouTube". The web and the admin app each have a copy.
 */
export function VideoControls({
  video,
  cancelled,
  formatTime,
  choose,
  hide,
}: {
  video: Video;
  /** A cancelled lesson: there is nothing to choose any more. */
  cancelled: boolean;
  formatTime: (iso: string) => string;
  choose: (after: After | null) => Promise<ActionResult>;
  hide: (confirmLive: boolean) => Promise<ActionResult>;
}) {
  const t = useTranslations("liveVideo");
  return (
    <>
      <Now video={video} formatTime={formatTime} />
      {cancelled ? null : (
        <Choice key={video.afterLesson.choice ?? ""} after={video.afterLesson} choose={choose} />
      )}
      {video.canHide ? <Hide hide={hide} /> : null}
      {video.simulated ? <p className="text-13 text-warning m-0">{t("simulated")}</p> : null}
    </>
  );
}

function Now({ video, formatTime }: { video: Video; formatTime: (iso: string) => string }) {
  const t = useTranslations("liveVideo");
  const { privacy, problem, change } = video;
  const none = problem ? "unknown" : change?.removed ? "removed" : "none";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-14 text-body">{t("now")}</span>
        <Badge tone={privacy ? TONE[privacy] : problem ? "warning" : "muted"}>
          {t(`privacy.${privacy ?? none}`)}
        </Badge>
      </div>
      {privacy === "public" ? <p className="text-13 text-warning m-0">{t("publicText")}</p> : null}
      {change && change.state !== "done" ? (
        <p role="status" className="text-13 text-warning m-0">
          {change.state === "failed"
            ? t("change.failed")
            : change.problem && change.nextAttemptAt
              ? t("change.retrying", { time: formatTime(change.nextAttemptAt) })
              : t("change.pending")}
        </p>
      ) : null}
      {change ? null : <p className="text-13 text-subtle m-0">{t("during")}</p>}
    </div>
  );
}

function Choice({
  after,
  choose,
}: {
  after: Schemas["LiveVideoAfter"];
  choose: (after: After | null) => Promise<ActionResult>;
}) {
  const t = useTranslations("liveVideo");
  const saved = after.choice ?? null;
  const [value, setValue] = useState(saved);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => {
          const answer = await choose(value);
          start(() => setResult(answer));
        });
      }}
    >
      <AfterLessonField
        fallback={after.default}
        value={value}
        disabled={pending}
        onChange={(next) => {
          setResult(null);
          setValue(next);
        }}
      />
      <Button
        type="submit"
        variant="outline"
        size="compact"
        className="self-start"
        loading={pending}
        disabled={value === saved}
      >
        {t("save")}
      </Button>
      <FormError result={result} />
    </form>
  );
}

/** Asks first; when the lesson is on air the API says so, and hiding needs a second yes. */
function Hide({ hide }: { hide: (confirmLive: boolean) => Promise<ActionResult> }) {
  const t = useTranslations("liveVideo");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const onAir = result?.ok === false && result.code === "lesson-on-air";
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setResult(null);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="danger-outline" size="compact" className="self-start">
          {t("hide")}
        </Button>
      </DialogTrigger>
      <DialogContent dismissible={false}>
        <DialogTitle>{t("hideTitle")}</DialogTitle>
        <DialogDescription>{t("hideText")}</DialogDescription>
        <FormError result={result} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="md">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button
            variant="danger-solid"
            size="md"
            loading={pending}
            onClick={() =>
              start(async () => {
                const answer = await hide(onAir);
                start(() => {
                  setResult(answer);
                  if (answer.ok) setOpen(false);
                });
              })
            }
          >
            {onAir ? t("hideAnyway") : t("hide")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

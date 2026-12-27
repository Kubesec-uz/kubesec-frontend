"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Field,
  Textarea,
  toast,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { sendFeedback } from "@/lib/actions/feedback";
import {
  FEEDBACK_TEXT_MAX,
  feedbackPage,
  SCREENSHOT_TYPES,
  screenshotProblem,
  type ScreenshotProblem,
} from "@/lib/feedback";

const NO_ANSWER: ActionResult = { ok: false, error: "unavailable" };

/**
 * What the visitor wants to say, the page it is about and, if they like, a screenshot. A click
 * beside the dialog does not close it: the text would be lost.
 */
export function FeedbackDialog({ pathname, onSent }: { pathname: string; onSent: () => void }) {
  const t = useTranslations("feedback");
  const tc = useTranslations("common");
  return (
    <DialogContent dismissible={false}>
      <DialogTitle>{t("title")}</DialogTitle>
      <DialogDescription>{t("lead")}</DialogDescription>
      <FeedbackForm page={feedbackPage(pathname)} onSent={onSent} cancel={tc("close")} />
    </DialogContent>
  );
}

function FeedbackForm({
  page,
  onSent,
  cancel,
}: {
  page: string;
  onSent: () => void;
  cancel: string;
}) {
  const t = useTranslations("feedback");
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [textMissing, setTextMissing] = useState(false);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [problem, setProblem] = useState<ScreenshotProblem | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const attach = (chosen: File | undefined) => {
    if (!chosen) return;
    const wrong = screenshotProblem(chosen);
    setProblem(wrong);
    setResult(null);
    if (!wrong) setScreenshot(chosen);
  };

  const send = () => {
    setResult(null);
    if (!text.trim()) {
      setTextMissing(true);
      return;
    }
    const form = new FormData();
    form.set("text", text);
    form.set("page", page);
    if (screenshot) form.set("screenshot", screenshot);
    startTransition(async () => {
      // The request itself can fail (no network): the text stays in the form.
      const answer = await sendFeedback(form).catch(() => NO_ANSWER);
      startTransition(() => {
        if (answer.ok) {
          toast({ tone: "success", title: t("sent") });
          onSent();
        } else {
          setResult(answer);
        }
      });
    });
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) send();
      }}
    >
      <Field label={t("text")} error={textMissing ? t("textMissing") : undefined}>
        <Textarea
          rows={5}
          tone="card"
          required
          maxLength={FEEDBACK_TEXT_MAX}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setTextMissing(false);
          }}
        />
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-14 text-body">{t("page")}</span>
        <code className="text-13 text-subtle [overflow-wrap:anywhere]" data-testid="feedback-page">
          {page}
        </code>
      </div>
      <div className="flex flex-col gap-2" role="group" aria-label={t("screenshot")}>
        <span className="text-14 text-body">{t("screenshot")}</span>
        <input
          ref={file}
          type="file"
          accept={SCREENSHOT_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="feedback-screenshot"
          onChange={(event) => {
            attach(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {screenshot ? (
          <span className="text-14 text-body-alt min-w-0 [overflow-wrap:anywhere]">
            {screenshot.name}
          </span>
        ) : null}
        <span className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={pending}
            onClick={() => file.current?.click()}
          >
            {t(screenshot ? "screenshotReplace" : "screenshotChoose")}
          </Button>
          {screenshot ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={pending}
              onClick={() => {
                setScreenshot(null);
                setProblem(null);
                setResult(null);
              }}
            >
              {t("screenshotRemove")}
            </Button>
          ) : null}
        </span>
        <span className="text-13 text-subtle">{t("screenshotHint")}</span>
        {problem ? (
          <span role="alert" className="text-13 text-danger">
            {t(problem)}
          </span>
        ) : null}
      </div>
      <p className="text-13 text-subtle m-0 leading-[1.5]">{t("privacy")}</p>
      <FormError result={result} />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" size="md" disabled={pending}>
            {cancel}
          </Button>
        </DialogClose>
        <Button type="submit" size="md" loading={pending}>
          {t("send")}
        </Button>
      </DialogFooter>
    </form>
  );
}

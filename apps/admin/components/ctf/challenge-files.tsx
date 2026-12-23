"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, CopyButton, Textarea } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ActionButton } from "@/components/forms/action-button";
import { deleteAttachment, exportChallenge } from "@/lib/actions/ctf";
import { outlineButton } from "@/lib/buttons";
import { CTF_LIMITS } from "@/lib/ctf";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";

type Challenge = Schemas["AdminChallenge"];

/** What an upload can say, each with its text under `ctf.files.errors`. */
type UploadProblem = "tooLarge" | "empty" | "timeout" | "tooMany" | "exists" | "failed";

/** The route handler's answer as one of the texts; the API's own explanation is shown under it. */
function problemOf(status: number, code: string): UploadProblem {
  if (status === 413) return "tooLarge";
  if (status === 504 || code === "timeout") return "timeout";
  if (code === "ctf-attachment-exists") return "exists";
  return "failed";
}

/**
 * The challenge's files. A file is sent as it is chosen: the raw bytes go to this app's route
 * handler (not a Server Action, which would buffer them and is limited to 3 MB here), which
 * streams them to the API with the administrator's token. Learners get a file as a download
 * only, never shown by the browser. A file over 20 MiB is refused before anything is sent.
 */
export function ChallengeFiles({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf.files");
  const f = formatsFor(useLocale());
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ kind: UploadProblem; detail?: string } | null>(null);
  const full = challenge.attachments.length >= CTF_LIMITS.attachments;

  const send = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    setProblem(null);
    if (file.size === 0) return setProblem({ kind: "empty" });
    if (file.size > CTF_LIMITS.attachmentBytes) return setProblem({ kind: "tooLarge" });
    if (full) return setProblem({ kind: "tooMany" });
    setBusy(true);
    try {
      const answer = await fetch(routes.ctfAttachmentUpload(challenge.id, file.name), {
        method: "POST",
        headers: { "content-type": "application/octet-stream" },
        body: file,
      });
      if (answer.ok) {
        router.refresh();
        return;
      }
      const body = (await answer.json().catch(() => null)) as {
        code?: string;
        detail?: string;
      } | null;
      setProblem({ kind: problemOf(answer.status, body?.code ?? ""), detail: body?.detail });
    } catch {
      setProblem({ kind: "failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {challenge.attachments.length === 0 ? (
        <p className="text-14 text-muted m-0">{t("none")}</p>
      ) : (
        <ul aria-label={t("list")} className="m-0 flex list-none flex-col gap-2 p-0">
          {challenge.attachments.map((file) => (
            <li
              key={file.id}
              data-attachment={file.name}
              className="border-line bg-base flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-14 text-fg font-mono break-all">{file.name}</span>
                <span className="text-13 text-subtle">
                  {t("size", { bytes: f.number(file.sizeBytes) })} ·{" "}
                  <span className="font-mono">sha256 {file.sha256.slice(0, 16)}…</span>
                </span>
              </span>
              <ActionButton
                run={() => deleteAttachment(challenge.id, file.id)}
                confirm={{
                  title: t("deleteTitle"),
                  text: t("deleteText", { name: file.name }),
                  action: t("delete"),
                }}
                variant="outline"
                size="compact"
                aria-label={t("deleteName", { name: file.name })}
              >
                {t("delete")}
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="text-14 text-body">
          {t("add")}
        </label>
        <input
          ref={input}
          id={id}
          type="file"
          disabled={busy || full}
          aria-describedby={`${id}-hint`}
          onChange={(event) => void send(event.target.files?.[0])}
          className="text-14 text-body file:rounded-input file:border-line-strong file:bg-base file:text-body min-h-11 file:mr-3 file:min-h-11 file:cursor-pointer file:border file:px-4"
        />
        <span id={`${id}-hint`} className="text-13 text-subtle">
          {t("hint", { max: CTF_LIMITS.attachments })}
        </span>
      </div>
      <div role="status" className="text-14 text-muted empty:hidden">
        {busy ? t("uploading") : null}
      </div>
      {problem ? (
        <div role="alert" className="text-14 text-warning flex flex-col gap-1">
          <span>{t(`errors.${problem.kind}`)}</span>
          {problem.detail ? (
            <span className="text-13 text-subtle font-mono wrap-anywhere">{problem.detail}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The challenge as YAML, for another server or for keeping. The file has the flag's keyed hash
 * (or the sealed pattern), never the flag, and imports back only where the keys are the same.
 */
export function ChallengeExport({ challenge }: { challenge: Challenge }) {
  const t = useTranslations("ctf.yaml");
  const id = useId();
  const [file, setFile] = useState<Schemas["ChallengeExport"] | null>(null);
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const load = () =>
    startTransition(async () => {
      const answer = await exportChallenge(challenge.id);
      startTransition(() => {
        setFailure(answer.ok ? null : answer);
        setFile(answer.ok ? answer.data : null);
      });
    });
  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-14 text-muted m-0">{t("exportText")}</p>
      <Button
        type="button"
        {...outlineButton}
        loading={pending}
        onClick={load}
        className="self-start px-[22px]"
      >
        {t("export")}
      </Button>
      <FormError result={failure} />
      {file ? (
        <>
          <label htmlFor={id} className="text-14 text-body font-mono">
            {file.fileName}
          </label>
          <Textarea
            id={id}
            readOnly
            rows={14}
            value={file.source}
            spellCheck={false}
            wrap="off"
            className="text-13 font-mono"
          />
          <div className="flex flex-wrap gap-2.5">
            <CopyButton
              text={file.source}
              label={t("copy")}
              copiedLabel={t("copied")}
              size="compact"
            />
            <Button asChild variant="outline" size="compact">
              <a
                href={`data:application/yaml;charset=utf-8,${encodeURIComponent(file.source)}`}
                download={file.fileName}
              >
                {t("download")}
              </a>
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

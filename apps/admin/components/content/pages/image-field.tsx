"use client";

import type { ActionFailure } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@/lib/page-blocks";
import type { BlockTools } from "./tools";

/**
 * Chooses, shows and removes one uploaded image. The file goes to the API as soon as it is
 * chosen; the block keeps only the image's id. The alt text is a field of the block, beside this
 * one.
 */
export function ImageField({
  label,
  mediaId,
  onChange,
  tools,
  error,
  removable,
}: {
  label: string;
  /** Empty while no image is chosen. */
  mediaId: string;
  onChange: (mediaId: string) => void;
  tools: Pick<BlockTools, "mediaUrl" | "upload">;
  error?: string;
  /** A member's photo may be taken away again; an image block is deleted as a whole. */
  removable?: boolean;
}) {
  const t = useTranslations("pages.image");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [refused, setRefused] = useState<"wrongType" | "tooLarge" | null>(null);
  const [failure, setFailure] = useState<ActionFailure | null>(null);

  const choose = (file: File | undefined) => {
    if (!file) return;
    setFailure(null);
    // The API decides by the file's own bytes; this only saves a round trip.
    const problem = !IMAGE_TYPES.includes(file.type)
      ? "wrongType"
      : file.size > IMAGE_MAX_BYTES
        ? "tooLarge"
        : null;
    setRefused(problem);
    if (problem) return;
    startTransition(async () => {
      const answer = await tools.upload(file);
      startTransition(() => {
        if (answer.ok) onChange(answer.data.id);
        else setFailure(answer);
      });
    });
  };

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint`}
      className="flex flex-col gap-2"
    >
      <span id={`${id}-label`} className="text-14 text-body">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {mediaId ? (
          // Beside its own alt text field: the picture itself adds nothing for a screen reader.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tools.mediaUrl(mediaId)}
            alt=""
            className="border-line-strong bg-base size-24 rounded-lg border object-contain"
          />
        ) : null}
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            choose(event.target.files?.[0]);
            // The same file can be chosen again after a refusal.
            event.target.value = "";
          }}
        />
        <Button
          variant="outline"
          size="md"
          loading={pending}
          onClick={() => input.current?.click()}
        >
          {mediaId ? t("replace") : t("choose")}
        </Button>
        {mediaId && removable ? (
          <Button variant="ghost" size="md" disabled={pending} onClick={() => onChange("")}>
            {t("remove")}
          </Button>
        ) : null}
      </div>
      <span id={`${id}-hint`} className="text-13 text-subtle">
        {t("hint")}
      </span>
      <span role="status" className="text-13 text-subtle empty:hidden">
        {pending ? t("uploading") : null}
      </span>
      {refused || (error && !mediaId) ? (
        <span role="alert" className="text-13 text-danger">
          {refused ? t(refused) : error}
        </span>
      ) : null}
      <FormError result={failure} />
    </div>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, CopyButton } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { rotateCode } from "@/lib/actions/classroom";
import { useFormat } from "@/lib/format";

/** "Talabalarni taklif qilish": the code and the invite link, copy buttons, a new code. */
export function InviteCard({
  classId,
  joinCode,
}: {
  classId: string;
  joinCode: Schemas["JoinCode"] | null;
}) {
  const t = useTranslations("classes.invite");
  const f = useFormat();
  const [code, setCode] = useState(joinCode);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const rotate = () =>
    start(async () => {
      const answer = await rotateCode(classId);
      setFailed(!answer.ok);
      if (answer.ok) setCode(answer.data);
    });

  return (
    <section aria-labelledby="invite-title" className="flex flex-col gap-3.5">
      <h2 id="invite-title" className="font-heading text-18 text-fg m-0 font-bold">
        {t("title")}
      </h2>
      {code ? (
        <>
          <div className="flex flex-col gap-1.5">
            <span className="text-12 text-subtle">{t("code")}</span>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <code data-testid="join-code" className="text-20 text-fg font-mono tracking-[0.12em]">
                {code.code}
              </code>
              <CopyButton
                text={code.code}
                label={t("copy")}
                copiedLabel={t("copied")}
                size="compact"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-12 text-subtle">{t("link")}</span>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-13 text-muted min-w-0 break-all">{code.inviteUrl}</span>
              <CopyButton
                text={code.inviteUrl}
                label={t("copy")}
                copiedLabel={t("copied")}
                size="compact"
              />
            </div>
          </div>
          {code.expiresAt ? (
            <p className="text-12 text-subtle m-0">
              {t("expires", { date: f.date(code.expiresAt) })}
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-14 text-muted m-0">{t("none")}</p>
      )}
      <Button
        variant="outline"
        size="compact"
        loading={pending}
        onClick={rotate}
        className="self-start"
      >
        {t("rotate")}
      </Button>
      {failed ? (
        <p role="alert" className="text-14 text-warning m-0">
          {t("failed")}
        </p>
      ) : null}
    </section>
  );
}

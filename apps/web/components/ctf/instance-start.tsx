"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { Link, useRouter } from "@/i18n/navigation";
import { startInstance } from "@/lib/actions/ctf";
import { routes } from "@/lib/routes";

/**
 * The challenge's environment. Starting it queues an ordinary lab session (backend D-231: the
 * same queue, limits and isolation as any lab), which opens on the lab screen; a session that is
 * still alive is opened again instead of started.
 */
export function InstanceStart({
  slug,
  challenge,
  sessionId,
  canStart,
}: {
  slug: string;
  challenge: string;
  /** The caller's live session of this challenge, if any. */
  sessionId: string | null;
  canStart: boolean;
}) {
  const t = useTranslations("ctfEvent.instance");
  const router = useRouter();
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const start = () =>
    startTransition(async () => {
      setFailure(null);
      const result = await startInstance(slug, challenge);
      if (result.ok) router.push(routes.ctfSession(result.data.sessionId, slug, challenge));
      else setFailure(result);
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-14 text-muted m-0">{t("text")}</p>
      {sessionId ? (
        <Button asChild size="md" className="self-start">
          <Link href={routes.ctfSession(sessionId, slug, challenge)}>{t("open")}</Link>
        </Button>
      ) : canStart ? (
        <Button size="md" className="self-start" loading={pending} onClick={start}>
          {t("start")}
        </Button>
      ) : (
        <p className="text-14 text-muted m-0">{t("closed")}</p>
      )}
      <FormError result={failure} />
    </div>
  );
}

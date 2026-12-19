"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Spinner } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FormError } from "@/components/form-error";
import { completeYoutube } from "@/lib/actions/live";
import { routes } from "@/lib/navigation";

/** Google's redirect lands here: the code and state go to the API once, then back to the list. */
export function YoutubeCallback({
  code,
  state,
  denied,
}: {
  code: string | null;
  state: string | null;
  denied: boolean;
}) {
  const t = useTranslations("live.youtube");
  const router = useRouter();
  const sent = useRef(false);
  const [result, setResult] = useState<ActionResult | null>(null);

  useEffect(() => {
    if (sent.current || denied || !code || !state) return;
    sent.current = true;
    void completeYoutube(code, state).then((answer) => {
      if (answer.ok) router.replace(routes.live);
      else setResult(answer);
    });
  }, [code, state, denied, router]);

  const broken = denied || !code || !state || (result && !result.ok);
  return (
    <div className="flex flex-col items-start gap-3.5">
      {broken ? (
        <>
          <p role="alert" className="text-15 text-warning m-0">
            {denied ? t("denied") : t("incomplete")}
          </p>
          <FormError result={result} />
          <Button asChild variant="outline" size="md">
            <Link href={routes.live}>{t("back")}</Link>
          </Button>
        </>
      ) : (
        <p role="status" className="text-15 text-body m-0 flex items-center gap-2.5">
          <Spinner /> {t("connecting")}
        </p>
      )}
    </div>
  );
}

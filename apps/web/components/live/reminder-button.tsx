"use client";

import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { setReminder } from "@/lib/actions/live";
import { loginHref } from "@/lib/routes";

/** "Eslatma qo'yish" / "Eslatma qo'yildi": a toggle; signed-out visitors are asked to sign in. */
export function ReminderButton({
  lessonId,
  initial,
  signedIn,
  next,
}: {
  lessonId: string;
  initial: boolean;
  signedIn: boolean;
  /** Where the visitor returns to after signing in. */
  next: string;
}) {
  const t = useTranslations("live.reminder");
  const [on, setOn] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  if (!signedIn) {
    return (
      <Button asChild variant="outline" size="compact">
        <Link href={loginHref(next)}>{t("signIn")}</Link>
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant={on ? "outline" : "gradient"}
        size="compact"
        aria-pressed={on}
        loading={pending}
        onClick={() =>
          start(async () => {
            const result = await setReminder(lessonId, !on);
            setFailed(!result.ok);
            if (result.ok) setOn(!on);
          })
        }
      >
        {on ? t("on") : t("off")}
      </Button>
      {failed ? (
        <span role="alert" className="text-12 text-warning">
          {t("failed")}
        </span>
      ) : null}
    </div>
  );
}

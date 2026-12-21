"use client";

import type { Schemas } from "@kubesec/api-client";
import { Badge } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { contentLang } from "@/components/content";
import { ActionButton } from "@/components/forms/action-button";
import { PanelRow } from "@/components/panel";
import { stopLabSession } from "@/lib/actions/labs";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { sessionStateTone } from "@/lib/tones";

type Session = Schemas["AdminSessionItem"];

/** "{user} · {title}", the name a session goes by in lists and in its stop button. */
export function useSessionLabel() {
  const t = useTranslations("labs");
  return (session: Session) => t("sessionLabel", { user: session.userName, title: session.title });
}

/** "Toʻxtatish" for one session: asks first, then stops it (reason `admin`). */
export function StopSession({ session }: { session: Session }) {
  const t = useTranslations("labs");
  const label = useSessionLabel()(session);
  return (
    <ActionButton
      {...outlineButton}
      aria-label={t("stopFor", { session: label })}
      run={() => stopLabSession(session.id)}
      confirm={{ title: t("stopTitle"), text: t("stopText"), action: t("confirmStop") }}
      doneLabel={t("stopped")}
    >
      {t("stop")}
    </ActionButton>
  );
}

/** "Faol sessiyalar" of AdminLabs.dc.html: who, which lab, its state and when it ends. */
export function SessionList({ sessions }: { sessions: Session[] }) {
  const t = useTranslations("labs");
  const label = useSessionLabel();
  const f = formatsFor(useLocale());
  return sessions.map((session) => (
    <PanelRow key={session.id} className="flex-wrap">
      <span className="flex min-w-0 flex-col gap-1">
        <span lang={contentLang(session)} className="text-fg wrap-anywhere">
          {label(session)}
        </span>
        <span className="text-13 text-muted flex flex-wrap items-center gap-2">
          <Badge tone={sessionStateTone[session.state]}>{t(`state.${session.state}`)}</Badge>
          {t(`purpose.${session.purpose}`)}
          {session.expiresAt ? ` · ${t("until", { time: f.dateTime(session.expiresAt) })}` : null}
        </span>
      </span>
      <StopSession session={session} />
    </PanelRow>
  ));
}

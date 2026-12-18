"use client";

import {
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
import { useState } from "react";
import { PanelRow } from "@/components/panel";
import { outlineButton } from "@/lib/buttons";

/** "Faol sessiyalar" rows. "To'xtatish" asks first, then removes the session (mock). */
export function SessionList({ sessions }: { sessions: { id: string; label: string }[] }) {
  const t = useTranslations("labs");
  const [rows, setRows] = useState(sessions);
  return rows.map((session) => (
    <PanelRow key={session.id}>
      <span>{session.label}</span>
      <Dialog>
        <DialogTrigger asChild>
          <Button {...outlineButton} aria-label={t("stopFor", { session: session.label })}>
            {t("stop")}
          </Button>
        </DialogTrigger>
        <DialogContent dismissible={false}>
          <DialogTitle>{t("stopTitle")}</DialogTitle>
          <DialogDescription>{t("stopText")}</DialogDescription>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="md">
                {t("cancel")}
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                variant="danger-solid"
                size="md"
                shape="rounded"
                onClick={() => setRows((current) => current.filter((s) => s.id !== session.id))}
              >
                {t("confirmStop")}
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PanelRow>
  ));
}

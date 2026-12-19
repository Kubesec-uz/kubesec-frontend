"use client";

import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { leaveClass, setArchived } from "@/lib/actions/classroom";

/** Archive / restore (the owner) and leave (a student): one button and the reason it failed. */
export function ClassMenu({
  classId,
  mode,
}: {
  classId: string;
  mode: "archive" | "restore" | "leave";
}) {
  const t = useTranslations("classes.menu");
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const run = () =>
    start(async () => {
      const result =
        mode === "leave"
          ? await leaveClass(classId)
          : await setArchived(classId, mode === "archive");
      setFailed(!result.ok);
    });
  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button
        variant={mode === "restore" ? "outline" : "danger-outline"}
        size="compact"
        loading={pending}
        onClick={run}
      >
        {t(mode)}
      </Button>
      {failed ? (
        <p role="alert" className="text-13 text-warning m-0">
          {t("failed")}
        </p>
      ) : null}
    </div>
  );
}

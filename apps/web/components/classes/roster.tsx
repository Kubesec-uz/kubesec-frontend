"use client";

import type { Schemas } from "@kubesec/api-client";
import { formatDate } from "@kubesec/api-client/format";
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Select,
  type Column,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { changeRole, removeMember } from "@/lib/actions/classroom";

/** The roster: the owner changes roles; teachers remove students (the owner stays). */
export function Roster({
  classId,
  members,
  canChangeRoles,
}: {
  classId: string;
  members: Schemas["ClassMember"][];
  canChangeRoles: boolean;
}) {
  const t = useTranslations("classes.roster");
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [removing, setRemoving] = useState<Schemas["ClassMember"] | null>(null);
  const run = (task: () => Promise<{ ok: boolean }>) =>
    start(async () => setFailed(!(await task()).ok));

  const columns: Column<Schemas["ClassMember"]>[] = [
    { key: "name", header: t("name"), cell: (m) => m.name ?? "—" },
    {
      key: "role",
      header: t("role"),
      cell: (m) =>
        canChangeRoles && !m.owner ? (
          <Select
            aria-label={`${t("role")}: ${m.name ?? ""}`}
            value={m.role}
            disabled={pending}
            onChange={(e) =>
              run(() => changeRole(classId, m.userId, e.target.value as Schemas["MemberRole"]))
            }
            className="w-auto"
          >
            <option value="student">{t("student")}</option>
            <option value="teacher">{t("teacher")}</option>
          </Select>
        ) : (
          <Badge tone={m.role === "teacher" ? "blue" : "muted"} variant="soft" size="sm">
            {m.owner ? t("owner") : t(m.role)}
          </Badge>
        ),
    },
    { key: "joined", header: t("joined"), cell: (m) => formatDate(m.joinedAt) },
    {
      key: "actions",
      header: t("actions"),
      hideHeader: true,
      align: "right",
      cell: (m) =>
        m.owner ? null : (
          <Button variant="danger-outline" size="compact" onClick={() => setRemoving(m)}>
            {t("remove")}
          </Button>
        ),
    },
  ];

  return (
    <section aria-labelledby="roster-title" className="flex min-w-0 flex-col gap-3.5">
      <h2 id="roster-title" className="font-heading text-20 text-fg m-0 font-bold">
        {t("title", { n: members.length })}
      </h2>
      <DataTable
        caption={t("title", { n: members.length })}
        columns={columns}
        rows={members}
        rowKey={(m) => m.userId}
        minWidth={520}
      />
      {failed ? (
        <p role="alert" className="text-14 text-warning m-0">
          {t("failed")}
        </p>
      ) : null}
      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogTitle>{t("removeTitle", { name: removing?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("removeText")}</DialogDescription>
          <div className="flex flex-wrap justify-end gap-2.5">
            <DialogClose asChild>
              <Button variant="outline" size="md">
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button
              variant="danger-solid"
              size="md"
              loading={pending}
              onClick={() => {
                const member = removing;
                setRemoving(null);
                if (member) run(() => removeMember(classId, member.userId));
              }}
            >
              {t("remove")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

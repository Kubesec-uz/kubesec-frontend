"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import {
  Button,
  Card,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Field,
  Textarea,
  toast,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { deleteAnnouncement, editAnnouncement } from "@/lib/actions/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";

type Announcement = Schemas["Announcement"];

/**
 * The class's announcements on the teacher's page, newest first. The author changes or deletes
 * their own (backend D-258); a colleague's is only shown. Not on the board (it draws the
 * composer only): the feed's card with two buttons.
 */
export function AnnouncementList({
  classId,
  announcements,
  me,
}: {
  classId: string;
  announcements: Announcement[];
  /** The signed-in teacher's id: whose announcements get the buttons. */
  me: string;
}) {
  const t = useTranslations("classes.announcements");
  const f = useFormat();
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  return (
    <section aria-labelledby="announcements-title" className="flex min-w-0 flex-col gap-3.5">
      <h2 id="announcements-title" className="font-heading text-20 text-fg m-0 font-bold">
        {t("title")}
      </h2>
      {announcements.length === 0 ? (
        <p className="text-14 text-muted m-0">{t("empty")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {announcements.map((announcement) => {
            const date = f.dateTime(announcement.createdAt);
            return (
              <Card
                key={announcement.id}
                asChild
                tone="surface"
                className="flex flex-col gap-2 p-4"
              >
                <li data-testid="announcement">
                  <span className="text-13 text-muted">
                    <b lang={CONTENT_LANG} className="text-fg">
                      {announcement.author.name}
                    </b>{" "}
                    · {date}
                    {announcement.editedAt
                      ? ` · ${t("edited", { date: f.dateTime(announcement.editedAt) })}`
                      : ""}
                  </span>
                  <p
                    lang={CONTENT_LANG}
                    className="text-15 text-body m-0 break-words whitespace-pre-line"
                  >
                    {announcement.body}
                  </p>
                  {announcement.author.id === me ? (
                    <span className="flex flex-wrap gap-2.5">
                      <Button
                        variant="outline"
                        size="compact"
                        aria-label={t("editOf", { date })}
                        onClick={() => setEditing(announcement)}
                      >
                        {t("edit")}
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="compact"
                        aria-label={t("deleteOf", { date })}
                        onClick={() => {
                          setFailure(null);
                          setRemoving(announcement);
                        }}
                      >
                        {t("delete")}
                      </Button>
                    </span>
                  ) : null}
                </li>
              </Card>
            );
          })}
        </ul>
      )}
      <FormError result={failure} />
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogTitle>{t("editTitle")}</DialogTitle>
          <DialogDescription>{t("editText")}</DialogDescription>
          {editing ? (
            <EditForm
              key={editing.id}
              classId={classId}
              announcement={editing}
              onDone={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogTitle>{t("deleteTitle")}</DialogTitle>
          <DialogDescription>{t("deleteText")}</DialogDescription>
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
                const announcement = removing;
                if (!announcement) return;
                start(async () => {
                  const answer = await deleteAnnouncement(classId, announcement.id);
                  setRemoving(null);
                  if (answer.ok) toast({ tone: "success", title: t("deleted") });
                  else setFailure(answer);
                });
              }}
            >
              {t("delete")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function EditForm({
  classId,
  announcement,
  onDone,
}: {
  classId: string;
  announcement: Announcement;
  onDone: () => void;
}) {
  const t = useTranslations("classes.announcements");
  const [result, action, pending] = useActionState(
    editAnnouncement.bind(null, classId, announcement.id),
    null as ActionResult | null,
  );
  useEffect(() => {
    if (!result?.ok) return;
    toast({ tone: "success", title: t("saved") });
    onDone();
  }, [result, t, onDone]);
  return (
    <form action={action} className="flex flex-col gap-3.5">
      <Field label={t("body")}>
        <Textarea
          name="body"
          required
          rows={5}
          maxLength={2000}
          lang={CONTENT_LANG}
          defaultValue={announcement.body}
        />
      </Field>
      <FormError result={result} />
      <div className="flex flex-wrap justify-end gap-2.5">
        <DialogClose asChild>
          <Button type="button" variant="outline" size="md">
            {t("cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" size="md" loading={pending}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}

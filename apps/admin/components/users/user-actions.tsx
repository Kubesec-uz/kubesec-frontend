"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Field, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { contentLang } from "@/components/content";
import { ActionButton } from "@/components/forms/action-button";
import { ActionForm } from "@/components/forms/action-form";
import { ReasonDialog } from "@/components/forms/ask-dialog";
import { RoleFields, rolesOf } from "@/components/users/role-fields";
import {
  blockUser,
  completeLesson,
  endSessions,
  hideTeacherPage,
  sendInvite,
  sendPasswordReset,
  setRoles,
  unblockUser,
} from "@/lib/actions/users";
import { outlineButton } from "@/lib/buttons";

/** Block, reset link, invitation and sessions of one account. */
export function UserActions({ user }: { user: Schemas["AdminUserDetail"] }) {
  const t = useTranslations("user");
  const tu = useTranslations("users");
  const [blocking, setBlocking] = useState(false);
  return (
    <div className="flex flex-wrap items-start gap-2.5">
      {user.status === "invited" ? (
        <ActionButton
          run={() => sendInvite(user.id)}
          doneLabel={t("inviteSent")}
          {...outlineButton}
        >
          {t("invite")}
        </ActionButton>
      ) : null}
      <ActionButton
        run={() => sendPasswordReset(user.id)}
        doneLabel={t("resetSent")}
        {...outlineButton}
      >
        {t("reset")}
      </ActionButton>
      <ActionButton
        run={() => endSessions(user.id)}
        confirm={{
          title: t("endTitle"),
          text: t("endText"),
          action: t("end"),
        }}
        doneLabel={t("ended")}
        {...outlineButton}
      >
        {t("end")}
      </ActionButton>
      {user.status === "blocked" ? (
        <ActionButton run={() => unblockUser(user.id)} doneLabel={t("unblocked")}>
          {tu("unblock")}
        </ActionButton>
      ) : (
        <ReasonDialog
          open={blocking}
          onOpenChange={setBlocking}
          trigger={<Button variant="danger-outline">{tu("block")}</Button>}
          title={tu("blockTitle", { name: user.displayName })}
          text={tu("blockText")}
          action={tu("block")}
          run={(reason) => blockUser(user.id, reason)}
        />
      )}
    </div>
  );
}

/**
 * Not keyed by `roles`: a save revalidates the page with the roles just saved, and a new key would
 * mount a new form, which loses its "Saqlandi" (found on the running stack, follow-up 12e).
 */
export function RolesForm({ id, roles }: { id: string; roles: Schemas["Role"][] }) {
  const t = useTranslations("user");
  return (
    <ActionForm save={(form) => setRoles(id, rolesOf(form))}>
      {(pending) => (
        <>
          <RoleFields selected={roles} />
          <Button type="submit" size="md" loading={pending} className="self-start">
            {t("saveRoles")}
          </Button>
        </>
      )}
    </ActionForm>
  );
}

/** Counts one lesson of the chosen course as completed, with a reason for the audit log. */
export function CompleteLessonForm({
  id,
  modules,
}: {
  id: string;
  modules: Schemas["AdminModule"][];
}) {
  const t = useTranslations("user");
  const [lesson, setLesson] = useState(modules.flatMap((module) => module.lessons)[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-col items-start gap-3">
      <Field label={t("override.lesson")} className="w-full">
        <Select
          size="md"
          value={lesson}
          onChange={(event) => {
            setLesson(event.target.value);
            setDone(false);
          }}
        >
          {modules.map((module) => (
            <optgroup key={module.id} label={module.title} lang={contentLang(module)}>
              {module.lessons.map((item) => (
                <option key={item.id} value={item.id} lang={contentLang(item)}>
                  {item.title}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      <ReasonDialog
        open={open}
        onOpenChange={setOpen}
        trigger={
          <Button {...outlineButton} disabled={!lesson}>
            {t("override.action")}
          </Button>
        }
        title={t("override.title")}
        text={t("override.text")}
        action={t("override.action")}
        run={async (reason) => {
          const result = await completeLesson(id, lesson, reason);
          setDone(result.ok);
          return result;
        }}
      />
      <span role="status" className="text-14 text-green-light empty:hidden">
        {done ? t("override.done") : null}
      </span>
    </div>
  );
}

/**
 * The teacher's public page (`/teachers/<slug>` on the site, backend D-259): an administrator
 * takes it down, or lets it show again. The API does not say whether it is hidden now, so both
 * buttons are offered and each says what it did; the teacher sees the state on their own form.
 */
export function TeacherPageControl({ id, name }: { id: string; name: string }) {
  const t = useTranslations("user.teacherPage");
  return (
    <div className="flex flex-wrap items-start gap-2.5">
      <ActionButton
        run={() => hideTeacherPage(id, true)}
        confirm={{ title: t("hideTitle", { name }), text: t("hideText"), action: t("hide") }}
        doneLabel={t("hidden")}
        variant="danger-outline"
      >
        {t("hide")}
      </ActionButton>
      <ActionButton
        run={() => hideTeacherPage(id, false)}
        doneLabel={t("shown")}
        {...outlineButton}
      >
        {t("show")}
      </ActionButton>
    </div>
  );
}

"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Card, CopyButton, Field, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormError } from "@/components/form-error";
import { createTeam, joinEvent, joinTeam } from "@/lib/actions/ctf";
import { CONTENT_LANG } from "@/lib/content-lang";

const none = null as ActionResult | null;

/** "Qoʻshilish": for an `invite` event with its code, otherwise one button. */
export function JoinPanel({ slug, access }: { slug: string; access: Schemas["EventAccess"] }) {
  const t = useTranslations("ctfEvent.join");
  const [result, action, pending] = useActionState(joinEvent.bind(null, slug), none);
  return (
    <Card tone="panel" radius="xl" asChild className="flex flex-col gap-3.5 p-5">
      <section aria-labelledby="ctf-join-title">
        <h2 id="ctf-join-title" className="font-heading text-20 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        <p className="text-14 text-muted m-0">{t(`text.${access}`)}</p>
        <form action={action} className="flex max-w-[420px] flex-col gap-3.5">
          {access === "invite" ? (
            <Field label={t("code")}>
              <Input
                name="inviteCode"
                required
                maxLength={64}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="font-mono"
              />
            </Field>
          ) : null}
          <FormError result={result} />
          <Button type="submit" size="md" loading={pending} className="self-start">
            {t("submit")}
          </Button>
        </form>
      </section>
    </Card>
  );
}

/**
 * A team event: the caller's team with its code, or the two ways into one. Without a team the
 * API takes no flag (`ctf-team-required`), and a team stays as it is after its first solve.
 */
export function TeamPanel({
  slug,
  team,
  maxTeamSize,
  open,
}: {
  slug: string;
  team: Schemas["TeamView"] | null;
  maxTeamSize: number | null;
  /** Teams can still be made and joined (the event has not ended). */
  open: boolean;
}) {
  const t = useTranslations("ctfEvent.team");
  const [created, create, creating] = useActionState(createTeam.bind(null, slug), none);
  const [joined, join, joining] = useActionState(joinTeam.bind(null, slug), none);
  return (
    <Card tone="panel" radius="xl" asChild className="flex flex-col gap-3.5 p-5">
      <section aria-labelledby="ctf-team-title">
        <h2 id="ctf-team-title" className="font-heading text-20 text-fg m-0 font-bold">
          {t("title")}
        </h2>
        {team ? (
          <>
            <p className="text-16 text-fg m-0 font-semibold [overflow-wrap:anywhere]">
              <span lang={CONTENT_LANG}>{team.name}</span>{" "}
              <span className="text-13 text-muted font-normal">
                {maxTeamSize
                  ? t("size", { n: team.members.length, max: maxTeamSize })
                  : t("members", { n: team.members.length })}
              </span>
            </p>
            <ul aria-label={t("membersLabel")} className="m-0 flex list-none flex-col gap-1.5 p-0">
              {team.members.map((member) => (
                <li key={member.userId} className="text-14 text-body flex flex-wrap gap-2">
                  <span lang={CONTENT_LANG}>{member.name}</span>
                  {member.captain ? <span className="text-subtle">{t("captain")}</span> : null}
                </li>
              ))}
            </ul>
            {team.locked ? (
              <p className="text-13 text-muted m-0">{t("locked")}</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-12 text-subtle">{t("code")}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <code data-testid="team-code" className="text-18 text-fg font-mono break-all">
                    {team.joinCode}
                  </code>
                  <CopyButton
                    text={team.joinCode}
                    label={t("copy")}
                    copiedLabel={t("copied")}
                    size="compact"
                  />
                </div>
                <span className="text-13 text-muted">{t("codeHint")}</span>
              </div>
            )}
          </>
        ) : open ? (
          <>
            <p className="text-14 text-muted m-0">{t("needed")}</p>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-5">
              <form action={create} className="flex flex-col gap-3.5">
                <Field label={t("name")}>
                  <Input name="name" required maxLength={60} autoComplete="off" />
                </Field>
                <FormError result={created} />
                <Button type="submit" size="md" loading={creating} className="self-start">
                  {t("create")}
                </Button>
              </form>
              <form action={join} className="flex flex-col gap-3.5">
                <Field label={t("joinCode")}>
                  <Input
                    name="code"
                    required
                    maxLength={64}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className="font-mono"
                  />
                </Field>
                <FormError result={joined} />
                <Button
                  type="submit"
                  variant="outline"
                  size="md"
                  loading={joining}
                  className="self-start"
                >
                  {t("join")}
                </Button>
              </form>
            </div>
          </>
        ) : (
          <p className="text-14 text-muted m-0">{t("none")}</p>
        )}
      </section>
    </Card>
  );
}

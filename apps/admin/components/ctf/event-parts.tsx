"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, CopyButton, Field, Input, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ActionButton } from "@/components/forms/action-button";
import { ReasonDialog } from "@/components/forms/ask-dialog";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import {
  addEventHint,
  disqualify,
  extendEvent,
  hideEventChallenge,
  newInviteCode,
  reinstate,
  saveEvent,
  setEventChallenges,
  setEventPublished,
  setWriteups,
} from "@/lib/actions/ctf";
import { outlineButton } from "@/lib/buttons";
import { apiTime, emptyHint, hasStarted, localTime, moved, toHintDraft } from "@/lib/ctf";
import { routes } from "@/lib/navigation";
import { challengeStatusTone, eventStateTone } from "@/lib/tones";
import { HintFieldset, SaveLine, useSave } from "./challenge-texts";

type Event = Schemas["AdminEvent"];
export type ChallengeChoice = Pick<
  Schemas["AdminChallengeSummary"],
  "id" | "title" | "slug" | "status" | "category"
>;

/**
 * The event's challenges, in the order of the board. Only published challenges can be added;
 * one that is in the list stays shown with its status, so a challenge that was archived
 * afterwards is seen. Saving sends the whole ordered list.
 */
export function EventChallenges({ event, all }: { event: Event; all: ChallengeChoice[] }) {
  const t = useTranslations("ctf");
  const [ids, setIds] = useState(() => event.challenges.map((challenge) => challenge.id));
  const [picked, setPicked] = useState("");
  const [dirty, setDirty] = useState(false);
  const { result, pending, run } = useSave();
  const known = new Map<string, ChallengeChoice>([
    ...event.challenges.map((challenge) => [challenge.id, challenge] as const),
    ...all.map((challenge) => [challenge.id, challenge] as const),
  ]);
  const free = all.filter(
    (challenge) => challenge.status === "published" && !ids.includes(challenge.id),
  );
  const set = (next: string[]) => {
    setIds(next);
    setDirty(true);
  };

  return (
    <div className="flex flex-col gap-3.5">
      {ids.length === 0 ? (
        <p className="text-14 text-muted m-0">{t("event.noChallenges")}</p>
      ) : (
        <ol aria-label={t("event.challengeList")} className="m-0 flex list-none flex-col gap-2 p-0">
          {ids.map((id, index) => {
            const challenge = known.get(id);
            const name = challenge?.title ?? id;
            return (
              <li
                key={id}
                data-challenge={challenge?.slug}
                className="border-line bg-base flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5"
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span className="text-13 text-subtle font-mono">{index + 1}.</span>
                  <span lang="uz" className="text-14 text-fg font-medium wrap-anywhere">
                    {name}
                  </span>
                  {challenge ? (
                    <>
                      <span className="text-13 text-subtle">
                        {t(`categories.${challenge.category}`)}
                      </span>
                      {challenge.status === "published" ? null : (
                        <Badge tone={challengeStatusTone[challenge.status]} size="sm">
                          {t(`statuses.${challenge.status}`)}
                        </Badge>
                      )}
                    </>
                  ) : null}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="compact"
                    disabled={index === 0}
                    aria-label={t("event.moveUp", { name })}
                    onClick={() => set(moved(ids, index, -1))}
                  >
                    ↑
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="compact"
                    disabled={index === ids.length - 1}
                    aria-label={t("event.moveDown", { name })}
                    onClick={() => set(moved(ids, index, 1))}
                  >
                    ↓
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="compact"
                    aria-label={t("event.removeName", { name })}
                    onClick={() => set(ids.filter((other) => other !== id))}
                  >
                    {t("event.remove")}
                  </Button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex flex-wrap items-end gap-2.5">
        <Field label={t("event.addChallenge")} className="min-w-0 flex-[1_1_260px]">
          <Select size="md" value={picked} onChange={(change) => setPicked(change.target.value)}>
            <option value="">{t("event.pick")}</option>
            {free.map((challenge) => (
              <option key={challenge.id} value={challenge.id} lang="uz">
                {challenge.title} ({challenge.slug})
              </option>
            ))}
          </Select>
        </Field>
        <Button
          type="button"
          {...outlineButton}
          disabled={!picked}
          onClick={() => {
            set([...ids, picked]);
            setPicked("");
          }}
        >
          {t("event.add")}
        </Button>
      </div>
      {free.length === 0 ? <p className="text-13 text-subtle m-0">{t("event.noneToAdd")}</p> : null}
      <SaveLine pending={pending} result={result} />
      <Button
        type="button"
        loading={pending}
        className="self-start"
        onClick={() =>
          run(
            () => setEventChallenges(event.id, ids),
            () => setDirty(false),
          )
        }
      >
        {t("event.saveChallenges")}
      </Button>
      <UnsavedGuard dirty={dirty} />
    </div>
  );
}

/**
 * The event's state and what moves it: publishing shows it to learners (its challenges only
 * from the start), a published event can become a draft again until it starts. An `invite`
 * event has a code, which the API keeps as a keyed hash: a new code is shown here once.
 */
export function EventPublish({ event }: { event: Event }) {
  const t = useTranslations("ctf");
  const [code, setCode] = useState<string | null>(null);
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const makeCode = () =>
    startTransition(async () => {
      const answer = await newInviteCode(event.id);
      startTransition(() => {
        setFailure(answer.ok ? null : answer);
        setCode(answer.ok ? answer.data.inviteCode : null);
      });
    });

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-14 text-body m-0 flex flex-wrap items-center gap-2.5">
        <Badge data-testid="event-state" tone={eventStateTone[event.state]}>
          {t(`states.${event.state}`)}
        </Badge>
        <span className="text-muted">{t(`event.stateText.${event.state}`)}</span>
      </p>
      <div className="flex flex-wrap items-start gap-2.5">
        {event.state === "draft" ? (
          <ActionButton run={() => setEventPublished(event.id, true)}>
            {t("event.publish")}
          </ActionButton>
        ) : null}
        {event.state === "scheduled" ? (
          <ActionButton run={() => setEventPublished(event.id, false)} {...outlineButton}>
            {t("event.unpublish")}
          </ActionButton>
        ) : null}
        <Button asChild {...outlineButton}>
          <Link href={routes.ctfMonitor(event.id)}>{t("event.openMonitor")}</Link>
        </Button>
      </div>
      {event.access === "invite" ? (
        <div className="border-line flex flex-col gap-2.5 border-t pt-3.5">
          <p className="text-14 text-body m-0 flex flex-wrap items-center gap-2.5">
            <span className="text-fg font-semibold">{t("event.invite.title")}</span>
            <Badge data-testid="invite-state" tone={event.inviteCodeSet ? "green" : "warning"}>
              {event.inviteCodeSet ? t("event.invite.set") : t("event.invite.unset")}
            </Badge>
          </p>
          <p className="text-13 text-subtle m-0">{t("event.invite.text")}</p>
          <Button
            type="button"
            {...outlineButton}
            loading={pending}
            onClick={makeCode}
            className="self-start px-[22px]"
          >
            {event.inviteCodeSet ? t("event.invite.replace") : t("event.invite.create")}
          </Button>
          <FormError result={failure} />
          {code ? (
            <div role="status" className="flex flex-col gap-2">
              <span className="text-13 text-warning">{t("event.invite.once")}</span>
              <div className="flex flex-wrap items-center gap-3">
                <code data-testid="invite-code" className="text-18 text-fg font-mono break-all">
                  {code}
                </code>
                <CopyButton
                  text={code}
                  label={t("event.invite.copy")}
                  copiedLabel={t("event.invite.copied")}
                  size="compact"
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ---- The monitor's actions --------------------------------------------------------------------

/** "Yashirish" / "Koʻrsatish" for a challenge of the event. */
export function HideChallengeButton({
  eventId,
  challenge,
}: {
  eventId: string;
  challenge: Schemas["MonitorChallenge"];
}) {
  const t = useTranslations("ctf.monitor");
  return (
    <ActionButton
      run={() => hideEventChallenge(eventId, challenge.id, !challenge.hidden)}
      variant="outline"
      size="compact"
      aria-label={t(challenge.hidden ? "showName" : "hideName", { name: challenge.title })}
    >
      {challenge.hidden ? t("show") : t("hide")}
    </ActionButton>
  );
}

/** A hint for one challenge of this event only, added while it runs. */
export function AddEventHint({
  eventId,
  challenges,
}: {
  eventId: string;
  challenges: Schemas["MonitorChallenge"][];
}) {
  const t = useTranslations("ctf.monitor");
  const [challenge, setChallenge] = useState(challenges[0]?.id ?? "");
  const [hint, setHint] = useState(emptyHint);
  const { result, pending, run, fail } = useSave();
  if (challenges.length === 0) return <p className="text-14 text-muted m-0">{t("noChallenges")}</p>;
  return (
    <div className="flex flex-col gap-3.5">
      <Field label={t("hintChallenge")}>
        <Select
          size="md"
          value={challenge}
          onChange={(change) => setChallenge(change.target.value)}
        >
          {challenges.map((item) => (
            <option key={item.id} value={item.id} lang="uz">
              {item.title}
            </option>
          ))}
        </Select>
      </Field>
      <HintFieldset hint={hint} change={(changed) => setHint((old) => ({ ...old, ...changed }))} />
      <SaveLine pending={pending} result={result} />
      <Button
        type="button"
        loading={pending}
        className="self-start"
        onClick={() => {
          const draft = toHintDraft(hint);
          if (!draft || !challenge) return fail(["body"]);
          run(
            () => addEventHint(eventId, challenge, draft),
            () => setHint(emptyHint),
          );
        }}
      >
        {t("addHint")}
      </Button>
    </div>
  );
}

/** Moves the end later (Tashkent time), opens write-ups, reveals the final scoreboard. */
export function EventControls({ event }: { event: Event }) {
  const t = useTranslations("ctf.monitor");
  const [endsAt, setEndsAt] = useState(() => localTime(event.endsAt));
  const { result, pending, run, fail } = useSave();
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end gap-2.5">
        <Field label={t("newEnd")} hint={t("zone")} className="min-w-0 flex-[1_1_240px]">
          <Input
            size="md"
            type="datetime-local"
            value={endsAt}
            onChange={(change) => setEndsAt(change.target.value)}
          />
        </Field>
        <Button
          type="button"
          {...outlineButton}
          loading={pending}
          onClick={() => {
            const at = apiTime(endsAt);
            if (!at || Date.parse(at) <= Date.parse(event.endsAt)) return fail(["endsAt"]);
            run(() => extendEvent(event.id, at));
          }}
        >
          {t("extend")}
        </Button>
      </div>
      <SaveLine pending={pending} result={result} />
      <div className="border-line flex flex-wrap items-start gap-2.5 border-t pt-3.5">
        <ActionButton
          run={() => setWriteups(event.id, !event.writeupsOpen)}
          doneLabel={t("done")}
          {...outlineButton}
        >
          {event.writeupsOpen ? t("closeWriteups") : t("openWriteups")}
        </ActionButton>
        {hasStarted(event.state) ? (
          <ActionButton
            run={() => saveEvent(event.id, { scoreboardRevealed: !event.scoreboardRevealed })}
            doneLabel={t("done")}
            {...outlineButton}
          >
            {event.scoreboardRevealed ? t("hideFinal") : t("revealFinal")}
          </ActionButton>
        ) : null}
      </div>
    </div>
  );
}

/** "Chetlatish" (asks for the reason the audit log keeps) or "Qaytarish" for a scorer. */
export function ScorerAction({ eventId, row }: { eventId: string; row: Schemas["AdminScoreRow"] }) {
  const t = useTranslations("ctf.monitor");
  const [open, setOpen] = useState(false);
  const who = { kind: row.kind, id: row.id };
  if (row.disqualified) {
    return (
      <ActionButton
        run={() => reinstate(eventId, who)}
        variant="outline"
        size="compact"
        aria-label={t("reinstateName", { name: row.name })}
      >
        {t("reinstate")}
      </ActionButton>
    );
  }
  return (
    <ReasonDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="compact"
          aria-label={t("disqualifyName", { name: row.name })}
        >
          {t("disqualify")}
        </Button>
      }
      title={t("disqualifyTitle", { name: row.name })}
      text={t("disqualifyText")}
      action={t("disqualify")}
      run={(reason) => disqualify(eventId, who, reason)}
    />
  );
}

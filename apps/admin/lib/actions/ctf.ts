"use server";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { change, submit } from "@/lib/api";
import { CTF_LIMITS } from "@/lib/ctf";
import { routes } from "@/lib/navigation";
import { isUuid } from "@/lib/params";

/**
 * The administrators' changes to CTF challenges and events (step 20 contract 3.9). core-api
 * checks the rights and writes the audit row of every change. A flag is only ever sent: no
 * action here answers with a flag, a hash or a pattern, and none logs what it was given.
 */

const refused: ActionResult<never> = { ok: false, error: "validation" };
const done = (result: ActionResult): ActionResult =>
  result.ok ? { ok: true, data: null } : result;
const byId = (id: string) => ({ params: { path: { id } } });

// ---- Challenges -------------------------------------------------------------------------------

/** Creates a challenge (a draft) and opens its editor. */
export async function createChallenge(draft: Schemas["ChallengeDraft"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/ctf/challenges", { body: draft }));
  if (!result.ok) return result;
  redirect(routes.ctfChallenge(result.data.id));
}

/** Changes the fields given; the flag has its own action. */
export async function saveChallenge(
  id: string,
  patch: Omit<Schemas["ChallengePatch"], "flag">,
): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      api.PATCH("/api/v1/admin/ctf/challenges/{id}", { ...byId(id), body: patch }),
    ),
  );
}

/**
 * Saves the texts: Uzbek is the challenge itself, Russian and English are its translations. A
 * language that is not given is left as it is.
 */
export async function saveChallengeTexts(
  id: string,
  texts: { uz: Schemas["ChallengeTranslation"] } & Partial<
    Record<"ru" | "en", Schemas["ChallengeTranslation"]>
  >,
): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  const base = await change((api) =>
    api.PATCH("/api/v1/admin/ctf/challenges/{id}", {
      ...byId(id),
      body: { title: texts.uz.title, description: texts.uz.description },
    }),
  );
  if (!base.ok) return base;
  for (const locale of ["ru", "en"] as const) {
    const text = texts[locale];
    if (!text) continue;
    const saved = await change((api) =>
      api.PUT("/api/v1/admin/ctf/challenges/{id}/translations/{locale}", {
        params: { path: { id, locale } },
        body: text,
      }),
    );
    if (!saved.ok) return saved;
  }
  return { ok: true, data: null };
}

/** Replaces the hints; one with an `id` is kept with its unlocks. Answers the saved list. */
export async function saveChallengeHints(
  id: string,
  hints: Schemas["HintDraft"][],
): Promise<ActionResult<Schemas["AdminHint"][]>> {
  if (!isUuid(id)) return refused;
  const result = await change((api) =>
    api.PUT("/api/v1/admin/ctf/challenges/{id}/hints", { ...byId(id), body: { hints } }),
  );
  return result.ok ? { ok: true, data: result.data.hints } : result;
}

/**
 * Sets the flag and its rules. The API hashes the value (or seals a pattern) at once; nothing of
 * it comes back, and the form that sent it is emptied.
 */
export async function setChallengeFlag(
  id: string,
  flag: Schemas["FlagInput"],
): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      api.PATCH("/api/v1/admin/ctf/challenges/{id}", { ...byId(id), body: { flag } }),
    ),
  );
}

export async function setChallengeStatus(
  id: string,
  status: Schemas["ChallengeStatus"],
): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/challenges/{id}/status", { ...byId(id), body: { status } }),
    ),
  );
}

/** Takes a file away. Adding one is a route handler (app/api/ctf/…/attachments): 20 MiB. */
export async function deleteAttachment(id: string, attachment: string): Promise<ActionResult> {
  if (!isUuid(id) || !isUuid(attachment)) return refused;
  return done(
    await change((api) =>
      api.DELETE("/api/v1/admin/ctf/challenges/{id}/attachments/{attId}", {
        params: { path: { id, attId: attachment } },
      }),
    ),
  );
}

/** Validates a challenge's YAML without saving: every error with its line and column. */
export async function validateChallengeYaml(
  source: string,
): Promise<ActionResult<Schemas["TemplateValidation"]>> {
  return submit((api) =>
    api.POST("/api/v1/admin/ctf/challenges/import/validate", { body: { source } }),
  );
}

/** Imports the YAML (replaces the challenge with its id or slug, else creates a draft) and opens it. */
export async function importChallenge(source: string): Promise<ActionResult> {
  const result = await change((api) =>
    api.POST("/api/v1/admin/ctf/challenges/import", { body: { source } }),
  );
  if (!result.ok) return result;
  redirect(routes.ctfChallenge(result.data.id));
}

/**
 * The challenge as YAML. The file carries the flag's keyed hash (or the sealed pattern), never
 * the flag, and imports back only on a server with the same keys (backend D-232).
 */
export async function exportChallenge(
  id: string,
): Promise<ActionResult<Schemas["ChallengeExport"]>> {
  if (!isUuid(id)) return refused;
  return submit((api) => api.GET("/api/v1/admin/ctf/challenges/{id}/export", byId(id)));
}

// ---- Events -----------------------------------------------------------------------------------

/** Creates an event (a draft) and opens its editor. */
export async function createEvent(draft: Schemas["EventDraft"]): Promise<ActionResult> {
  const result = await change((api) => api.POST("/api/v1/admin/ctf/events", { body: draft }));
  if (!result.ok) return result;
  redirect(routes.ctfEvent(result.data.id));
}

export async function saveEvent(id: string, patch: Schemas["EventPatch"]): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) => api.PATCH("/api/v1/admin/ctf/events/{id}", { ...byId(id), body: patch })),
  );
}

/** Sets the event's challenges, in this order. */
export async function setEventChallenges(
  id: string,
  challengeIds: string[],
): Promise<ActionResult> {
  if (!isUuid(id) || !challengeIds.every(isUuid)) return refused;
  return done(
    await change((api) =>
      api.PUT("/api/v1/admin/ctf/events/{id}/challenges", { ...byId(id), body: { challengeIds } }),
    ),
  );
}

/** Publishes the event, or makes it a draft again (only before its start). */
export async function setEventPublished(id: string, published: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      published
        ? api.POST("/api/v1/admin/ctf/events/{id}/publish", byId(id))
        : api.POST("/api/v1/admin/ctf/events/{id}/unpublish", byId(id)),
    ),
  );
}

/**
 * A new invite code: the old one stops working. The API keeps a keyed hash only, so this answer
 * is the one time the code can be read.
 */
export async function newInviteCode(id: string): Promise<ActionResult<Schemas["InviteCode"]>> {
  if (!isUuid(id)) return refused;
  return change((api) => api.POST("/api/v1/admin/ctf/events/{id}/invite-code", byId(id)));
}

/** Hides a challenge from the learners of a running event, or shows it again. */
export async function hideEventChallenge(
  id: string,
  challenge: string,
  hidden: boolean,
): Promise<ActionResult> {
  if (!isUuid(id) || !isUuid(challenge)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/challenges/{cid}/hide", {
        params: { path: { id, cid: challenge } },
        body: { hidden },
      }),
    ),
  );
}

/** Adds a hint to a challenge for this event only. */
export async function addEventHint(
  id: string,
  challenge: string,
  hint: Schemas["HintDraft"],
): Promise<ActionResult> {
  if (!isUuid(id) || !isUuid(challenge)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/challenges/{cid}/hints", {
        params: { path: { id, cid: challenge } },
        body: hint,
      }),
    ),
  );
}

/** Moves the end of the event later. */
export async function extendEvent(id: string, endsAt: string): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/extend", { ...byId(id), body: { endsAt } }),
    ),
  );
}

type Scorer = { kind: Schemas["ScorerKind"]; id: string };
const scorer = ({ kind, id }: Scorer) => (kind === "team" ? { teamId: id } : { userId: id });

export async function disqualify(id: string, who: Scorer, reason: string): Promise<ActionResult> {
  const why = reason.trim();
  if (!isUuid(id) || !isUuid(who.id) || !why || why.length > CTF_LIMITS.reason) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/disqualify", {
        ...byId(id),
        body: { ...scorer(who), reason: why },
      }),
    ),
  );
}

export async function reinstate(id: string, who: Scorer): Promise<ActionResult> {
  if (!isUuid(id) || !isUuid(who.id)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/reinstate", { ...byId(id), body: scorer(who) }),
    ),
  );
}

/** Lets participants share write-ups (after the end), or takes that back. */
export async function setWriteups(id: string, open: boolean): Promise<ActionResult> {
  if (!isUuid(id)) return refused;
  return done(
    await change((api) =>
      api.POST("/api/v1/admin/ctf/events/{id}/writeups", { ...byId(id), body: { open } }),
    ),
  );
}

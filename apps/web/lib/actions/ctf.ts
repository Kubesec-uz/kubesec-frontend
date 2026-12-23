"use server";

import type { Schemas } from "@kubesec/api-client";
import { ApiError } from "@kubesec/api-client";
import { actionFailure, type ActionFailure, type ActionResult } from "@kubesec/api-client/result";
import { redirect } from "next/navigation";
import { api, submit } from "@/lib/api";
import { retryAfterSeconds } from "@/lib/ctf";
import { isSlug, isUuid } from "@/lib/params";
import { revalidateLocalized } from "@/lib/revalidate";
import { routes } from "@/lib/routes";

/**
 * A learner's changes in a CTF event (step 20 contract 3.7). After each one the event's pages are
 * read again; the other participants hear of it through the event's stream.
 */

const refused: ActionFailure = { ok: false, error: "validation" };
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function refresh(slug: string) {
  revalidateLocalized(routes.ctfEvent(slug));
  revalidateLocalized(routes.ctfCompetitions);
}

/** Joins the event; an `invite` event takes its code from the form. */
export async function joinEvent(
  slug: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  if (!isSlug(slug)) return refused;
  const inviteCode = text(form, "inviteCode") || null;
  const result = await submit((client) =>
    client.POST("/api/v1/ctf/events/{slug}/join", {
      params: { path: { slug } },
      body: { inviteCode },
    }),
  );
  if (result.ok) refresh(slug);
  return result.ok ? { ok: true, data: null } : result;
}

/** Makes a team; the caller is its captain and gets the code the others join with. */
export async function createTeam(
  slug: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const name = text(form, "name");
  if (!isSlug(slug) || !name) return refused;
  const result = await submit((client) =>
    client.POST("/api/v1/ctf/events/{slug}/teams", { params: { path: { slug } }, body: { name } }),
  );
  if (result.ok) refresh(slug);
  return result.ok ? { ok: true, data: null } : result;
}

/** Joins a team by its code. */
export async function joinTeam(
  slug: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const code = text(form, "code");
  if (!isSlug(slug) || !code) return refused;
  const result = await submit((client) =>
    client.POST("/api/v1/ctf/events/{slug}/teams/join", {
      params: { path: { slug } },
      body: { code },
    }),
  );
  if (result.ok) refresh(slug);
  return result.ok ? { ok: true, data: null } : result;
}

/** Takes a hint (also a free one is taken explicitly, backend D-235); its cost is charged once. */
export async function unlockHint(
  slug: string,
  challenge: string,
  hint: string,
): Promise<ActionResult<Schemas["HintBody"]>> {
  if (!isSlug(slug) || !isUuid(challenge) || !isUuid(hint)) return refused;
  const result = await submit((client) =>
    client.POST("/api/v1/ctf/events/{slug}/challenges/{id}/hints/{hintId}/unlock", {
      params: { path: { slug, id: challenge, hintId: hint } },
    }),
  );
  if (result.ok) refresh(slug);
  return result;
}

/** Starts the challenge's environment: an ordinary lab session, opened on the lab screen. */
export async function startInstance(
  slug: string,
  challenge: string,
): Promise<ActionResult<Schemas["InstanceStarted"]>> {
  if (!isSlug(slug) || !isUuid(challenge)) return refused;
  const result = await submit((client) =>
    client.POST("/api/v1/ctf/events/{slug}/challenges/{id}/instance", {
      params: { path: { slug, id: challenge } },
    }),
  );
  if (result.ok) refresh(slug);
  return result;
}

/** What the flag form is told. A wrong flag is `wrong` and nothing else, whatever was typed. */
export type FlagAnswer =
  | { kind: "correct"; points: number | null; firstBlood: boolean }
  | { kind: "wrong" }
  /** Too many tries: the try was not checked; `seconds` is how long to wait. */
  | { kind: "rateLimited"; seconds: number }
  | { kind: "failed"; failure: ActionFailure };

/**
 * Checks a flag. The flag is read from the form, sent to the API and forgotten: it is not
 * logged, not put into an error and not sent back to the browser.
 */
export async function submitFlag(
  slug: string,
  challenge: string,
  form: FormData,
): Promise<FlagAnswer> {
  const flag = String(form.get("flag") ?? "");
  if (!isSlug(slug) || !isUuid(challenge) || flag.trim() === "" || flag.length > 512) {
    return { kind: "failed", failure: refused };
  }
  let answer;
  try {
    answer = await (
      await api()
    ).POST("/api/v1/ctf/events/{slug}/challenges/{id}/submit", {
      params: { path: { slug, id: challenge } },
      body: { flag },
    });
  } catch {
    return { kind: "failed", failure: { ok: false, error: "unavailable", code: "unreachable" } };
  }
  const { response } = answer;
  if (response.status === 401) redirect(routes.login);
  if (response.status === 429) {
    return { kind: "rateLimited", seconds: retryAfterSeconds(response.headers.get("retry-after")) };
  }
  if (!response.ok || !answer.data) {
    const problem = answer.error as Schemas["Problem"] | undefined;
    return {
      kind: "failed",
      failure: actionFailure(new ApiError(response.status, problem?.code ? problem : undefined)),
    };
  }
  if (!answer.data.correct) return { kind: "wrong" };
  refresh(slug);
  return {
    kind: "correct",
    points: answer.data.pointsAwarded ?? null,
    firstBlood: answer.data.firstBlood === true,
  };
}

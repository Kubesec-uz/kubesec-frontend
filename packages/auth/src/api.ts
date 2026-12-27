import "server-only";
import {
  createApiClient,
  isApiError,
  unwrap,
  type ApiClient,
  type ApiResult,
  type Body,
} from "@kubesec/api-client";
import { actionFailure, type ActionResult } from "@kubesec/api-client/result";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

type Request<R> = (api: ApiClient) => Promise<R>;

export type ApiOptions = {
  getAccessToken: () => Promise<string | null>;
  /** The page's interface language; the API answers problems in it (D-19.1). */
  getLocale?: () => Promise<string>;
  /** Where signed-out and blocked users go. */
  signInHref: string;
  blockedHref: string;
  /**
   * Where an account goes that nobody invited, during the closed beta (backend D-290); without it
   * it goes where users without the rights do.
   */
  uninvitedHref?: string;
  /** Where users without the rights for a page go; without it they get the error page. */
  forbiddenHref?: string;
  /** Where a learner goes when the content needs a paid plan. */
  plansHref?: string;
};

/**
 * Access to core-api for Server Components and Server Actions. The access token stays on the
 * server; the address comes from KUBESEC_API_URL at run time.
 */
export function createApi({
  getAccessToken,
  getLocale,
  signInHref,
  blockedHref,
  uninvitedHref,
  forbiddenHref,
  plansHref,
}: ApiOptions) {
  const api = cache(async () =>
    createApiClient({
      baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
      token: await getAccessToken(),
      locale: getLocale ? await getLocale() : null,
    }),
  );

  /** Errors that have a screen of their own; returns for all others. */
  function leave(error: unknown) {
    if (!isApiError(error)) return;
    if (error.status === 401) redirect(signInHref);
    if (error.code === "account-blocked") redirect(blockedHref);
    if (error.code === "invite-only" && uninvitedHref) redirect(uninvitedHref);
    if (error.code === "plan-required" && plansHref) redirect(plansHref);
    if (error.status === 403 && forbiddenHref) redirect(forbiddenHref);
  }

  return {
    api,

    /**
     * Data a page cannot do without: 404 shows the not-found page (or calls `onNotFound`, which
     * redirects), other errors `error.tsx`.
     */
    async load<R extends ApiResult>(
      request: Request<R>,
      onNotFound: () => never = notFound,
    ): Promise<Body<R>> {
      try {
        return await unwrap(request(await api()));
      } catch (error) {
        leave(error);
        if (isApiError(error, 404)) onNotFound();
        throw error;
      }
    },

    /** Data a page can do without: `null` when the API has none or does not answer. */
    async loadOptional<R extends ApiResult>(request: Request<R>): Promise<Body<R> | null> {
      try {
        return await unwrap(request(await api()));
      } catch (error) {
        if (!isApiError(error)) throw error;
        if (error.status !== 401 && error.status !== 404) {
          console.error("API request failed:", error.message);
        }
        return null;
      }
    },

    /** A change made by a Server Action; the form shows the error. */
    async submit<R extends ApiResult>(request: Request<R>): Promise<ActionResult<Body<R>>> {
      try {
        return { ok: true, data: await unwrap(request(await api())) };
      } catch (error) {
        if (isApiError(error, 401)) redirect(signInHref);
        return actionFailure(error);
      }
    },
  };
}

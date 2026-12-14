import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authConfigured } from "@/auth";
import { mockLearner } from "@/lib/mock/learn";
import { routes } from "@/lib/navigation";
import { getSessionUser } from "@/lib/session";

export type Learner = { name: string; initials: string };

/**
 * The learner for cabinet pages. With Keycloak configured a session is required (signed-out
 * visitors go to /login); without it (local stub) the design's placeholder user is shown.
 * Cached per request: the layout, header and page share one session lookup.
 */
export const getLearner = cache(async (): Promise<Learner> => {
  if (!authConfigured) return mockLearner;
  const user = await getSessionUser();
  if (!user) redirect(routes.login);
  return { name: user.name?.trim() || mockLearner.name, initials: user.initials };
});

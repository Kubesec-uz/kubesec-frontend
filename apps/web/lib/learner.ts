import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { routes } from "@/lib/routes";

export type Learner = { name: string; initials: string };

/**
 * The learner for cabinet pages; signed-out visitors go to /login (proxy.ts does the same and
 * keeps the way back). Cached per request: the layout, header and page share one lookup.
 */
export const getLearner = cache(async (): Promise<Learner> => {
  const user = await getSessionUser();
  if (!user) redirect(routes.login);
  return { name: user.name?.trim() || user.email || "", initials: user.initials };
});

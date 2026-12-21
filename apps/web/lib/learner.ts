import "server-only";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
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
  if (!user) redirect({ href: routes.login, locale: await getLocale() });
  return { name: user.name?.trim() || user.email || "", initials: user.initials };
});

import "server-only";
import { createApi } from "@kubesec/auth/api";
import { getLocale } from "next-intl/server";
import { getAccessToken } from "@/auth";
import { routes } from "@/lib/routes";

export const { api, load, loadOptional, submit } = createApi({
  getAccessToken,
  // Problems come back in the page's language (D-19.1, D-19.40).
  getLocale: () => getLocale(),
  signInHref: routes.login,
  blockedHref: `${routes.login}?error=blocked`,
  plansHref: routes.pricing,
});

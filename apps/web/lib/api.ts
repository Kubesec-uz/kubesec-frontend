import "server-only";
import { createApi } from "@kubesec/auth/api";
import { getLocale } from "next-intl/server";
import { getAccessToken } from "@/auth";
import { routes } from "@/lib/routes";

/**
 * The API answers in the page's language (Accept-Language, D-19.1). The sign-in, blocked,
 * uninvited and plan pages have no prefix here: the proxy sends them to the visitor's language.
 */
export const { api, load, loadOptional, submit } = createApi({
  getAccessToken,
  getLocale,
  signInHref: routes.login,
  blockedHref: `${routes.login}?error=blocked`,
  uninvitedHref: `${routes.login}?error=invite`,
  plansHref: routes.pricing,
});

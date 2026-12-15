import "server-only";
import { createApi } from "@kubesec/auth/api";
import { getAccessToken } from "@/auth";
import { routes } from "@/lib/routes";

export const { api, load, loadOptional, submit } = createApi({
  getAccessToken,
  signInHref: routes.login,
  blockedHref: `${routes.login}?error=blocked`,
  plansHref: routes.pricing,
});

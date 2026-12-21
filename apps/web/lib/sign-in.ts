import { safeRedirect } from "@kubesec/auth/tokens";
import type { Locale } from "../i18n/config";
import { routes, splitLocale } from "./routes";

/**
 * What `/auth/start` can open. The pages themselves are the themed pages of the identity server
 * (apps/auth-theme); the visitor never sees a form of this app in between.
 */
export const signInModes = ["login", "register", "github", "password", "two-factor"] as const;
export type SignInMode = (typeof signInModes)[number];

/** The extra parameters of the authorization request for each mode. */
const PARAMS: Record<SignInMode, Record<string, string>> = {
  login: {},
  register: { prompt: "create" },
  github: { kc_idp_hint: "github" },
  // Application-initiated actions: the user changes the password or sets up the one-time code and
  // comes back, without an account console.
  password: { kc_action: "UPDATE_PASSWORD" },
  "two-factor": { kc_action: "CONFIGURE_TOTP" },
};

export const signInParams = (mode: SignInMode) => PARAMS[mode];

export const isSignInMode = (value: string | null): value is SignInMode =>
  signInModes.some((mode) => mode === value);

/** Pages nobody wants to come back to after signing in: the landing page and the auth screens. */
const NOT_A_RETURN = [routes.login, routes.register, routes.forgotPassword, "/auth"];

function worthReturning(path: string) {
  const pathname = splitLocale(path.split(/[?#]/)[0] ?? "").path;
  if (pathname === routes.home) return false;
  return !NOT_A_RETURN.some((page) => pathname === page || pathname.startsWith(`${page}/`));
}

/**
 * Where the visitor lands after signing in: the page that asked for it (`callbackUrl`), else the
 * page of this site they came from (`referer`), else the dashboard.
 */
export function returnPath(
  callbackUrl: string | null | undefined,
  referer: string | null | undefined,
  host: string | null | undefined,
): string {
  const asked = safeRedirect(callbackUrl, "");
  if (asked && worthReturning(asked)) return asked;
  if (referer && host && URL.canParse(referer)) {
    const from = new URL(referer);
    const path = from.pathname + from.search;
    if (from.host === host && safeRedirect(path, "") && worthReturning(path)) return path;
  }
  return routes.learn;
}

/**
 * The address that starts the sign-in (or an account action) and returns to `callbackUrl`. It has
 * no language prefix (a route handler, not a page): `locale` asks the sign-in page for the same
 * language (`ui_locales`).
 */
export function startHref(mode: SignInMode, callbackUrl?: string, locale?: Locale) {
  const query = new URLSearchParams({ mode });
  if (callbackUrl) query.set("callbackUrl", callbackUrl);
  if (locale) query.set("locale", locale);
  return `/auth/start?${query}`;
}

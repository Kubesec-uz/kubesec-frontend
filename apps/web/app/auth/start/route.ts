import { safeRedirect } from "@kubesec/auth/tokens";
import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, signIn } from "@/auth";
import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/i18n/config";
import { inviteOnly } from "@/lib/beta";
import { localizedHref, routes } from "@/lib/routes";
import { isSignInMode, signInParams } from "@/lib/sign-in";

/**
 * A path and no host: behind a proxy `nextUrl` has the address this server listens on
 * (`https://0.0.0.0:3000`), which no browser can open.
 */
const redirectTo = (path: string) =>
  new NextResponse(null, { status: 307, headers: { location: path } });

/**
 * Starts the sign-in: Authorization Code with PKCE, straight to the themed page of the identity
 * server. `/login` and `/register` redirect here, so the visitor sees one form, not two.
 *
 * Only a real page load may start it. The router's own requests (prefetch, client-side
 * navigation) get an empty answer; the router then loads the address as a page.
 *
 * The sign-in page opens in the language of the page the visitor came from (`?locale=`, else the
 * cookie, else Accept-Language): `ui_locales` (OpenID Connect Core 1.0 §3.1.2.1).
 */
export async function GET(request: NextRequest) {
  const { headers, nextUrl, cookies } = request;
  if (headers.has("rsc") || headers.has("next-router-prefetch") || headers.has("purpose")) {
    return new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  const asked = nextUrl.searchParams.get("locale");
  const cookie = cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(asked)
    ? asked
    : isLocale(cookie)
      ? cookie
      : negotiateLocale(headers.get("accept-language"));
  if (!authConfigured) {
    return redirectTo(localizedHref(locale, `${routes.login}?error=Configuration`));
  }
  const mode = nextUrl.searchParams.get("mode");
  // The closed beta: the identity server takes no registrations, our form does (D-19.93).
  if (mode === "register" && inviteOnly()) {
    return redirectTo(localizedHref(locale, routes.register));
  }
  const afterwards = safeRedirect(nextUrl.searchParams.get("callbackUrl"), routes.learn);
  return signIn(
    "keycloak",
    { redirectTo: afterwards },
    { ...signInParams(isSignInMode(mode) ? mode : "login"), ui_locales: locale },
  );
}

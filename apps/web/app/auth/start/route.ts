import { safeRedirect } from "@kubesec/auth/tokens";
import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, signIn } from "@/auth";
import { routes } from "@/lib/routes";
import { isSignInMode, signInParams } from "@/lib/sign-in";

/**
 * Starts the sign-in: Authorization Code with PKCE, straight to the themed page of the identity
 * server. `/login` and `/register` redirect here, so the visitor sees one form, not two.
 *
 * Only a real page load may start it. The router's own requests (prefetch, client-side
 * navigation) get an empty answer; the router then loads the address as a page.
 */
export async function GET(request: NextRequest) {
  const { headers, nextUrl } = request;
  if (headers.has("rsc") || headers.has("next-router-prefetch") || headers.has("purpose")) {
    return new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  if (!authConfigured) {
    return NextResponse.redirect(new URL(`${routes.login}?error=Configuration`, nextUrl));
  }
  const mode = nextUrl.searchParams.get("mode");
  const redirectTo = safeRedirect(nextUrl.searchParams.get("callbackUrl"), routes.learn);
  return signIn("keycloak", { redirectTo }, signInParams(isSignInMode(mode) ? mode : "login"));
}

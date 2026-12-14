import { signIn } from "@/auth";
import { safeRedirect } from "@/lib/auth-utils";

/** The admin app has no sign-in screen: go straight to Keycloak, then back to the page. */
export async function GET(request: Request) {
  const callbackUrl = new URL(request.url).searchParams.get("callbackUrl");
  await signIn("keycloak", { redirectTo: safeRedirect(callbackUrl) });
}

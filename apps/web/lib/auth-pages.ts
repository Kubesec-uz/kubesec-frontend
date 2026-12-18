import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfigured } from "@/auth";
import { returnPath, startHref, type SignInMode } from "@/lib/sign-in";

/**
 * For `/login` and `/register`: goes straight to the themed sign-in page. Returns only when there
 * is something to say first (an error came back, or sign-in is not set up).
 */
export async function openSignIn(mode: SignInMode, callbackUrl?: string, error?: string) {
  if (error || !authConfigured) return;
  const from = await headers();
  const host = from.get("x-forwarded-host") ?? from.get("host");
  redirect(startHref(mode, returnPath(callbackUrl, from.get("referer"), host)));
}

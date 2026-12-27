import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SignInProblem } from "@/components/auth/sign-in-problem";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { openSignIn } from "@/lib/auth-pages";
import { inviteOnly } from "@/lib/beta";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("tabs.register") };
}

type Search = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

/**
 * Opens the themed "register" page at once; renders only when the sign-in came back with an error.
 * During the closed beta that page is closed, and this is the form with an invite code (D-19.93).
 */
export default async function Page({ searchParams }: Search) {
  if (inviteOnly()) return <SignUpForm />;
  const { callbackUrl, error } = await searchParams;
  await openSignIn("register", callbackUrl, error);
  return <SignInProblem mode="register" callbackUrl={callbackUrl} error={error} />;
}

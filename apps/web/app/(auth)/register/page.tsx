import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SignInProblem } from "@/components/auth/sign-in-problem";
import { openSignIn } from "@/lib/auth-pages";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("tabs.register") };
}

type Search = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

/** Opens the themed "register" page at once; renders only when the sign-in came back with an error. */
export default async function Page({ searchParams }: Search) {
  const { callbackUrl, error } = await searchParams;
  await openSignIn("register", callbackUrl, error);
  return <SignInProblem mode="register" callbackUrl={callbackUrl} error={error} />;
}

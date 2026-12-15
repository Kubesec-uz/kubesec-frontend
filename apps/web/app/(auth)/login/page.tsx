import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountForm } from "@/components/auth/account-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("tabs.login") };
}

type Search = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

export default async function Page({ searchParams }: Search) {
  const { callbackUrl, error } = await searchParams;
  return <AccountForm mode="login" callbackUrl={callbackUrl} error={error} />;
}

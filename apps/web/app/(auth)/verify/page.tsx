import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { VerifyForm } from "@/components/auth/verify-form";
import { mocksEnabled } from "@/lib/mocks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("verifyTitle") };
}

/**
 * Auth.dc.html "verify" state. A sample screen: Keycloak mails a reset link, not a code, so
 * nothing leads here.
 */
export default function VerifyPage() {
  if (!mocksEnabled) notFound();
  return <VerifyForm />;
}

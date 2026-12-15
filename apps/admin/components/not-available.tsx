import { EmptyState } from "@kubesec/ui";
import { useTranslations } from "next-intl";

/** A screen whose API does not exist yet (see lib/mocks.ts). */
export function NotAvailable({ className }: { className?: string }) {
  const t = useTranslations("unavailable");
  return <EmptyState title={t("title")} description={t("text")} className={className} />;
}

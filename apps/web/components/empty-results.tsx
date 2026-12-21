import { Button, EmptyState } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<typeof EmptyState>, "title"> & {
  /** Defaults to the approved "Hech narsa topilmadi". */
  title?: ComponentProps<typeof EmptyState>["title"];
};

/** EmptyState with the app's default title; pages may pass their own title/description. */
export function EmptyResults({ title, ...props }: Props) {
  const t = useTranslations("empty");
  return <EmptyState title={title ?? t("title")} {...props} />;
}

/** "Filtrlarni tozalash" under a search or filter that matched nothing (SystemStates board). */
export function EmptyResetButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("empty");
  return (
    <button
      type="button"
      onClick={onClick}
      className="touch-target text-14 text-accent hover:text-accent-hover underline"
    >
      {t("reset")}
    </button>
  );
}

/** The way on from an empty list, e.g. "Katalogni koʻrish" (SystemStates board). */
export function EmptyLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild size="sm" className="min-h-11 px-5">
      <Link href={href}>{children}</Link>
    </Button>
  );
}

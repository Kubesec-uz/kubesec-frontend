import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { outlineButton } from "@/lib/buttons";

/**
 * The way on from an empty list (SystemStates board): with a filter set, "Filtrlarni tozalash"
 * back to the unfiltered list; without one, the page's own add link, if it has one.
 */
export function EmptyAction({
  filtered,
  listHref,
  add,
}: {
  filtered: boolean;
  /** The list without its filter. */
  listHref: string;
  add?: { href: string; label: string };
}) {
  const t = useTranslations("common");
  if (filtered) {
    return (
      <Button asChild {...outlineButton}>
        <Link href={listHref}>{t("resetFilters")}</Link>
      </Button>
    );
  }
  if (!add) return null;
  return (
    <Button asChild>
      <Link href={add.href}>{add.label}</Link>
    </Button>
  );
}

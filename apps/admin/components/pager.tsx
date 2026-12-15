import { PagerSimple } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { withQuery } from "@/lib/navigation";

/**
 * Pages of a list. The API pages with cursors, which only lead forward: the way back is the first
 * page (or the browser's back button). Nothing is shown when everything fits on one page.
 */
export function Pager({
  path,
  query = {},
  cursor,
  next,
}: {
  path: string;
  query?: Record<string, string | undefined>;
  cursor?: string;
  next?: string | null;
}) {
  const t = useTranslations("pager");
  if (!cursor && !next) return null;
  return (
    <PagerSimple
      summary=""
      previous={(className) =>
        cursor ? (
          <Link href={withQuery(path, query)} className={className}>
            ← {t("first")}
          </Link>
        ) : null
      }
      next={(className) =>
        next ? (
          <Link href={withQuery(path, { ...query, cursor: next })} className={className}>
            {t("next")} →
          </Link>
        ) : null
      }
    />
  );
}

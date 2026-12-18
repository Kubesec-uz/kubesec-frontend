"use client";

import { formatNumber } from "@kubesec/api-client/format";
import { CountUp } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { kubeTotal } from "@/lib/actions/learning";
import { useEventually } from "@/lib/eventually";

/**
 * After a lesson counts: "+10 KUBE" pops in and the total counts up from what it was, once the
 * API has credited the points (it does so shortly after). The numbers are the API's: the total
 * before the lesson and after it. If nothing is credited in time (a lesson done before), nothing
 * is shown. Reduced motion: both appear as they are.
 */
export function PointsEarned({ before }: { before: number }) {
  const after = useEventually(true, kubeTotal, (total) => total > before);
  if (after == null) return null;
  return <PointsLine before={before} after={after} />;
}

/** "+10 KUBE" and the total counting up from `before` to `after` (also on /dev/states). */
export function PointsLine({ before, after }: { before: number; after: number }) {
  const t = useTranslations("lesson");
  const total = { n: formatNumber(after) };
  return (
    <span className="flex flex-wrap items-center gap-2.5">
      <span className="motion-pop rounded-pill bg-success-soft text-14 text-green-light px-2.5 py-[3px] font-bold">
        {t("points", { n: formatNumber(after - before) })}
      </span>
      <span className="text-14 text-muted">
        {/* Counting digits would be read out one by one: the final total is read instead. */}
        <span aria-hidden="true">
          {t.rich("pointsTotal", {
            ...total,
            count: () => <CountUp from={before} value={after} />,
          })}
        </span>
        <span className="visually-hidden">
          {t.rich("pointsTotal", { ...total, count: (chunks) => chunks })}
        </span>
      </span>
    </span>
  );
}

import { AdminPageHeader, Skeleton, SkeletonGroup } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Suspense, type ReactNode } from "react";

/*
 * Loading layouts in the shape of the admin pages (SystemStates board: skeletons, not spinners;
 * nothing before 300 ms). Only list pages use them: a page that can answer 404 must not stream,
 * or its status would already be 200.
 */

/** The page's content, with `fallback` while it loads. */
export function Loading({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
}

const repeat = (n: number) => Array.from({ length: n }, (_, i) => i);

function Group({ children }: { children: ReactNode }) {
  const t = useTranslations("common");
  return (
    <SkeletonGroup label={t("loading")} className="flex flex-col gap-[22px]">
      {children}
    </SkeletonGroup>
  );
}

function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="border-line-strong overflow-hidden rounded-xl border">
      <Skeleton className="h-[41px] rounded-none" />
      {repeat(rows).map((i) => (
        <div key={i} className="border-line flex h-11 items-center gap-6 border-t px-5">
          <Skeleton className="h-5 flex-[2_1_0]" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="rounded-pill h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

/** AdminUsers/AdminCourses/…: the title (known at once), the filters and the table. */
export function ListSkeleton({ title, filters = 4 }: { title: ReactNode; filters?: number }) {
  return (
    <Group>
      <AdminPageHeader title={title} subtitle={<Skeleton className="h-[19px] w-32" />} />
      {filters > 0 ? (
        <div className="flex flex-wrap gap-2.5">
          {repeat(filters).map((i) => (
            <Skeleton key={i} className="rounded-pill h-[25px] w-20" />
          ))}
        </div>
      ) : null}
      <TableSkeleton />
    </Group>
  );
}

/** AdminOverview.dc.html below its heading: four numbers, the chart and clusters, the events. */
export function OverviewSkeleton() {
  return (
    <Group>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {repeat(4).map((i) => (
          <Skeleton key={i} className="h-[92px] rounded-xl" />
        ))}
      </div>
      <div className="flex flex-wrap gap-[18px]">
        <Skeleton className="h-[288px] min-w-0 flex-[999_1_480px] rounded-xl max-md:h-[311px]" />
        <Skeleton className="h-[288px] min-w-0 flex-[1_1_300px] rounded-xl max-md:h-[257px]" />
      </div>
      <TableSkeleton rows={3} />
    </Group>
  );
}

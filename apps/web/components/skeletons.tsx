import { Skeleton, SkeletonGroup } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Suspense, type ReactNode } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { PageGlow } from "@/components/page-glow";

/*
 * Loading layouts in the shape of the pages they stand for (SystemStates board: skeletons, not
 * spinners; nothing before 300 ms). A page puts its data-bound part in <Loading>: while the API
 * answers, a client-side navigation shows the new page's frame at once and these blocks.
 *
 * Only pages that never answer 404 use them: once a page streams, the status is already 200.
 */

/** The page's content, with `fallback` while it loads. */
export function Loading({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
}

function Group({ className, children }: { className?: string; children: ReactNode }) {
  const t = useTranslations("common");
  return (
    <SkeletonGroup label={t("loading")} className={className}>
      {children}
    </SkeletonGroup>
  );
}

const repeat = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Dashboard.dc.html: welcome, "continue" card and stats, tabs, my courses and activity. */
export function DashboardSkeleton() {
  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader quick />
        <Group className="max-w-page mx-auto box-content flex flex-col gap-6 px-6 pt-6 pb-10">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-[43px] w-[min(420px,100%)] max-md:h-[86px]" />
            <Skeleton className="h-6 w-[min(320px,100%)]" />
          </div>
          <div className="flex flex-wrap gap-5">
            <Skeleton className="h-[260px] min-w-0 flex-[999_1_560px] rounded-xl max-md:h-[300px]" />
            <Skeleton className="h-[260px] min-w-0 flex-[1_1_320px] rounded-xl max-md:h-[245px]" />
          </div>
        </Group>
      </div>
      <div aria-hidden="true" className="border-line bg-base h-[54px] border-y" />
      <main className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-7 pb-16">
        <Group className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
            <Skeleton className="h-10 w-[min(420px,100%)]" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(250px,100%),1fr))] gap-4">
              {repeat(3).map((i) => (
                <Skeleton key={i} className="rounded-card h-[191px]" />
              ))}
            </div>
          </div>
          <Skeleton className="h-[375px] min-w-0 flex-[1_1_300px] rounded-xl max-md:h-[430px]" />
        </Group>
        <Skeleton className="h-[239px] rounded-xl" />
      </main>
    </>
  );
}

/** Courses.dc.html: the filter column and the card grid (the heading stays as it is). */
export function CatalogSkeleton() {
  return (
    <Group className="max-w-page mx-auto box-content flex min-h-screen flex-wrap items-start gap-7 px-6 pt-2 pb-20">
      <Skeleton className="rounded-card h-[404px] max-w-[280px] min-w-0 flex-[1_1_240px]" />
      <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="rounded-input h-11 w-[min(320px,100%)]" />
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-[18px]">
          {repeat(6).map((i) => (
            <Skeleton key={i} className="rounded-card h-[379px] max-md:h-[346px]" />
          ))}
        </div>
      </div>
    </Group>
  );
}

/** Articles.dc.html: heading, search and tags, the featured article, the card grid. */
export function ArticlesSkeleton() {
  return (
    <>
      <PageGlow />
      <main className="max-w-narrow mx-auto box-content flex min-h-screen flex-col gap-8 px-6 pt-14 pb-24">
        <Group className="flex flex-col gap-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-[17px] w-16" />
              <Skeleton className="h-[61px] w-[231px]" />
            </div>
            <Skeleton className="rounded-input h-[52px] min-w-[254px] flex-[0_1_394px]" />
          </div>
          <div className="flex gap-2">
            {repeat(4).map((i) => (
              <Skeleton key={i} className="rounded-pill h-10 w-28" />
            ))}
          </div>
          <Skeleton className="rounded-card h-[278px] max-md:h-[729px]" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5">
            {repeat(4).map((i) => (
              <Skeleton key={i} className="rounded-card h-[226px]" />
            ))}
          </div>
        </Group>
      </main>
    </>
  );
}

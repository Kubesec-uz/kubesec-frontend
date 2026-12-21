import { allPages } from "@kubesec/api-client";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@kubesec/ui";
import type { ReactNode } from "react";
import { CourseCatalog } from "@/components/courses/course-catalog";
import { CatalogSkeleton, Loading } from "@/components/skeletons";
import { load } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const [t, tm] = await Promise.all([getTranslations("courseDetail"), getTranslations("meta")]);
  return { title: t("crumb"), description: tm("courses") };
}

/**
 * Courses.dc.html. `?view=paths` (the "O'quv yo'llari" menu link) is accepted and renders
 * this same page: design gap — Paths screen pending (docs/decisions.md).
 */
export default function CoursesPage({ searchParams }: { searchParams: Search }) {
  return (
    <Loading
      fallback={
        <main>
          <Hero lead={<Skeleton className="h-[27px] w-[min(420px,80vw)]" />} />
          <CatalogSkeleton />
        </main>
      }
    >
      <Catalog searchParams={searchParams} />
    </Loading>
  );
}

type Search = Promise<{ view?: string; q?: string }>;

async function Catalog({ searchParams }: { searchParams: Search }) {
  const { q } = await searchParams;
  const t = await getTranslations("courses");
  const courses = await allPages((cursor) =>
    load((api) => api.GET("/api/v1/courses", { params: { query: { cursor, limit: 100 } } })),
  );
  return (
    <main>
      <Hero
        lead={
          <p className="text-18 text-muted m-0">
            <b className="text-fg">{t("leadCount", { n: courses.length })}</b>
            {t("leadText")}
          </p>
        }
      />
      <CourseCatalog courses={courses} initialQuery={typeof q === "string" ? q : ""} />
    </main>
  );
}

function Hero({ lead }: { lead: ReactNode }) {
  const t = useTranslations("courses");
  return (
    <section className="bg-app-hero">
      <div className="max-w-page mx-auto box-content flex flex-col items-center gap-3.5 px-6 pt-16 pb-10 text-center">
        <h1 className="font-heading text-52 text-fg m-0 font-bold">{t("title")}</h1>
        {lead}
      </div>
    </section>
  );
}

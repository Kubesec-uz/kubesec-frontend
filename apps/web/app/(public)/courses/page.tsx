import { getTranslations } from "next-intl/server";
import { CourseCatalog } from "@/components/courses/course-catalog";

/**
 * Courses.dc.html. `?view=paths` (the "O'quv yo'llari" menu link) is accepted and renders
 * this same page: design gap — Paths screen pending (docs/decisions.md).
 */
export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string }>;
}) {
  const { q } = await searchParams;
  const t = await getTranslations("courses");
  return (
    <main>
      <section className="bg-app-hero">
        <div className="max-w-page mx-auto box-content flex flex-col items-center gap-3.5 px-6 pt-16 pb-10 text-center">
          <h1 className="font-heading text-52 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-18 text-muted m-0">
            <b className="text-fg">{t("leadCount")}</b>
            {t("leadText")}
          </p>
        </div>
      </section>
      <CourseCatalog initialQuery={typeof q === "string" ? q : ""} />
    </main>
  );
}

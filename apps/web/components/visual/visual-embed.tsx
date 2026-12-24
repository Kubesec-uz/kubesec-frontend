import { cardVariants, cn } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { loadOptional } from "@/lib/api";
import { isSlug } from "@/lib/params";
import { routes } from "@/lib/routes";
import { VisualLessonView } from "./visual-lesson-view";

/** A `visual` block of a text, as the API answers it (`PageBlock`, type `visual`). */
export type VisualBlock = {
  type: "visual";
  visualId: string;
  /** Present when the visual lesson is published. */
  slug?: string | null;
  title?: string | null;
};

/**
 * A visual lesson drawn inside a text (the `visual` block of lessons and docs pages). In a
 * course lesson it is read through the lesson (`…/lessons/{lesson}/visuals/{slug}`, the lesson's
 * own access rule), anywhere else through the public route, which answers only for a visual
 * lesson that a public text shows (backend D-254). One that cannot be read is a short note, so
 * the text around it stays readable. It reports nothing: the lesson around it has its own end.
 */
export async function VisualEmbed({
  block,
  lesson,
  headingLevel = 3,
}: {
  block: VisualBlock;
  /** The course lesson whose text shows the block; absent on a public page. */
  lesson?: { courseSlug: string; lessonSlug: string };
  /** The level of the visual lesson's title inside the text. */
  headingLevel?: 2 | 3;
}) {
  const [t, locale] = await Promise.all([getTranslations("visual"), getLocale()]);
  const slug = block.slug && isSlug(block.slug) ? block.slug : null;
  const visual = slug
    ? await loadOptional((api) =>
        lesson
          ? api.GET(
              "/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}/visuals/{visual_slug}",
              {
                params: {
                  path: {
                    slug: lesson.courseSlug,
                    lesson_slug: lesson.lessonSlug,
                    visual_slug: slug,
                  },
                },
              },
            )
          : api.GET("/api/v1/visual-lessons/{slug}", { params: { path: { slug } } }),
      )
    : null;

  if (!visual) {
    return (
      <p
        role="note"
        data-visual-embed="missing"
        className={cn(cardVariants({ radius: "md" }), "text-14 text-muted m-0 px-4 py-3")}
      >
        {block.title ? <span className="text-fg font-semibold">{block.title}. </span> : null}
        {t("missing")}
      </p>
    );
  }
  const lang = visual.locale === locale ? undefined : visual.locale;
  const Heading = `h${headingLevel}` as const;
  return (
    <figure data-visual-embed={visual.slug} className="m-0 flex min-w-0 flex-col gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Heading lang={lang} className="font-heading text-22 text-fg m-0 font-bold wrap-anywhere">
          {visual.title}
        </Heading>
        {/* Only a visual lesson that everyone may read has a page of its own. */}
        {lesson ? null : (
          <Link
            href={routes.visualLesson(visual.slug)}
            className="text-14 text-accent hover:text-accent-hover underline underline-offset-2"
          >
            {t("open")}
          </Link>
        )}
      </figcaption>
      <VisualLessonView lesson={visual} headingLevel={3} />
    </figure>
  );
}

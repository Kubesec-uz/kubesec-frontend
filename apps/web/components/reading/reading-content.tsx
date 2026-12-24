import type { Schemas } from "@kubesec/api-client";
import { cardVariants, cn, ReadingBlocks, type ReadingLabels } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { VisualEmbed } from "@/components/visual/visual-embed";
import { recordingEmbed } from "@/lib/live";
import { routes } from "@/lib/routes";

/** Where this app serves an uploaded image (app/api/media/[id]/route.ts). */
const mediaUrl = (id: string) => `/api/media/${id}`;

/** The block renderer's words in the page's language. */
export async function readingLabels(): Promise<ReadingLabels> {
  const t = await getTranslations("reading");
  return {
    copy: t("copy"),
    copied: t("copied"),
    copyCode: t("copyCode"),
    copyCommands: t("copyCommands"),
    terminal: t("terminal"),
    table: t("table"),
    headingLink: t("headingLink"),
    callout: {
      note: t("callout.note"),
      warning: t("callout.warning"),
      security: t("callout.security"),
    },
    quiz: t("quiz"),
    quizOpen: t("quizOpen"),
    lab: t("lab"),
    labOpen: t("labOpen"),
    visual: t("visual"),
    visualOpen: t("visualOpen"),
    video: t("video"),
    videoOpen: t("videoOpen"),
  };
}

/**
 * The text of a lesson or a docs page (the reading blocks of step 21), with this app's
 * addresses: a quiz opens as a lesson of the same course, a lab card leads to the lab catalogue
 * (a lab has no page of its own), a recording to its live lesson, a visual lesson to its page.
 */
export async function ReadingContent({
  blocks,
  lang,
  courseSlug,
  lessonSlug,
}: {
  blocks: Schemas["PageBlock"][];
  /** The language of the text, when it is not the page's. */
  lang?: string;
  /** In a lesson: its course, for the quiz cards. */
  courseSlug?: string;
  /** In a lesson: its slug, so that a visual lesson in the text is read through the lesson. */
  lessonSlug?: string;
}) {
  return (
    <ReadingBlocks
      blocks={blocks}
      lang={lang}
      labels={await readingLabels()}
      mediaUrl={mediaUrl}
      videoEmbed={recordingEmbed}
      // A visual lesson is drawn in place (step 21); one that cannot be read is a short note.
      renderVisual={(block) => (
        <VisualEmbed
          block={block}
          lesson={courseSlug && lessonSlug ? { courseSlug, lessonSlug } : undefined}
        />
      )}
      links={{
        quiz: (block) =>
          courseSlug && block.slug ? `${routes.learn}/${courseSlug}/${block.slug}` : undefined,
        // Only a lab the catalogue has (the API then gives its title).
        lab: (block) => (block.title ? routes.play : undefined),
        visual: (block) => (block.slug ? routes.visualLesson(block.slug) : undefined),
        video: (block) => (block.lectureId ? routes.liveLesson(block.lectureId) : undefined),
      }}
    />
  );
}

/** The text is shown in Uzbek because it has no translation in the page's language yet. */
export async function FallbackNotice() {
  const t = await getTranslations("reading");
  return (
    <p
      role="note"
      data-print="hide"
      className={cn(
        cardVariants({ tone: "warning", radius: "md" }),
        "text-14 text-body m-0 self-start px-4 py-3 leading-[1.6]",
      )}
    >
      {t("fallback")}
    </p>
  );
}

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { cardVariants, cn } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { formatters } from "@/lib/format";
import { VisualLessonPlayer } from "./visual-lesson-player";

type Lesson = Schemas["PublicVisualLesson"];

/** "8 daq · 6 qadam", as on the design board. */
export async function VisualMeta({ lesson }: { lesson: Lesson }) {
  const t = await getTranslations("visual");
  return (
    <span className="border-line-strong text-13 text-body rounded-pill self-start border px-3 py-1.5">
      {t("meta", { minutes: lesson.duration, steps: lesson.steps.length })}
    </span>
  );
}

/** The lesson is shown in Uzbek because it has no translation in the page's language yet. */
async function Fallback() {
  const t = await getTranslations("visual");
  return (
    <p
      role="note"
      className={cn(
        cardVariants({ tone: "warning", radius: "md" }),
        "text-14 text-body m-0 self-start px-4 py-3 leading-[1.6]",
      )}
    >
      {t("fallback")}
    </p>
  );
}

/** Where the statements were checked, when, and with which tool versions. */
async function Sources({ lesson, level }: { lesson: Lesson; level: 2 | 3 }) {
  const { sources, toolVersions, lastChecked } = lesson;
  if (sources.length === 0 && toolVersions.length === 0 && !lastChecked) return null;
  const t = await getTranslations("visual");
  const f = formatters(await getLocale());
  const Heading = `h${level}` as const;
  return (
    // Not a landmark: a text that shows the picture has a "Sources" region of its own.
    <div data-visual-sources={lesson.slug} className="text-14 text-muted flex flex-col gap-2">
      <Heading className="text-14 text-fg m-0 font-semibold">{t("sources")}</Heading>
      {sources.length > 0 ? (
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
          {sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                rel="noopener noreferrer"
                target="_blank"
                lang="en"
                className="text-accent hover:text-accent-hover wrap-anywhere underline underline-offset-2"
              >
                {source.title}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {toolVersions.length > 0 ? (
        <p className="m-0">
          {t("toolVersions")}:{" "}
          <span lang="en" className="font-mono">
            {toolVersions.map(({ tool, version }) => `${tool} ${version}`).join(", ")}
          </span>
        </p>
      ) : null}
      {lastChecked ? (
        <p className="m-0">{t("lastChecked", { date: f.date(lastChecked) })}</p>
      ) : null}
    </div>
  );
}

/**
 * A visual lesson below its own heading: the fallback notice, the player and the sources. The
 * heading (title, summary) is the caller's: an `h1` on the standalone page, the lesson screen's
 * own on /learn, none inside a text.
 */
export async function VisualLessonView({
  lesson,
  complete,
  done,
  headingLevel = 2,
}: {
  lesson: Lesson;
  /** In a course: reports the lesson complete (the last step calls it once). */
  complete?: () => Promise<ActionResult>;
  done?: boolean;
  /** The level of the step's title; the goals and sources take the next one. */
  headingLevel?: 2 | 3;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4" data-visual-lesson={lesson.slug}>
      {lesson.localeFallback ? <Fallback /> : null}
      <VisualLessonPlayer
        lesson={lesson}
        complete={complete}
        done={done}
        headingLevel={headingLevel}
      />
      <Sources lesson={lesson} level={headingLevel} />
    </div>
  );
}

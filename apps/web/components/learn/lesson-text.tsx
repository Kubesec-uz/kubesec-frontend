import type { Schemas } from "@kubesec/api-client";
import { CheckIcon, cn, isSafeHref, pageOutline } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { DotList } from "@/components/content";
import { DocBlocks } from "@/components/doc-blocks";
import { Outline } from "@/components/reading/outline";
import { FallbackNotice, ReadingContent } from "@/components/reading/reading-content";
import { Link } from "@/i18n/navigation";
import {
  CONTENT_LANG,
  contentLang,
  readingMeasure,
  readingMeasureWrapped,
} from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";
import { LessonResume } from "./lesson-resume";

const sectionTitle = "font-heading text-19 text-fg m-0 font-semibold";
const list = "m-0 flex list-none flex-col gap-2 p-0";

/** A titled part of the lesson around its text: goals, prerequisites, sources, labs. */
function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className={sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * The optional text of a lesson (step 21): under the player of a video lesson and the questions
 * of a quiz, and the body of a text lesson. A lesson that has only the step 19 blocks is drawn
 * from them.
 */
export function LessonBlocks({
  view,
  courseSlug,
}: {
  view: Schemas["LessonView"];
  courseSlug: string;
}) {
  const lang = contentLang(view);
  if (view.content.length > 0) {
    return (
      <ReadingContent
        blocks={view.content}
        lang={lang}
        courseSlug={courseSlug}
        lessonSlug={view.lesson.slug}
      />
    );
  }
  return <DocBlocks blocks={view.blocks} lang={lang} />;
}

/**
 * A text lesson in the reading layout (the Docs board's column inside the Lesson board's
 * frame): what the reader will learn and should know first, the text, then its sources, the
 * labs that go with it and when it was last checked. `children` (the "done" button, the
 * neighbours, the comments) end the column. The outline stands to the right of the column and
 * wraps under it on a narrow screen.
 */
export async function LessonText({
  view,
  courseSlug,
  children,
}: {
  view: Schemas["LessonView"];
  courseSlug: string;
  children: ReactNode;
}) {
  const [t, tr, tc, f] = await Promise.all([
    getTranslations("lesson"),
    getTranslations("reading"),
    getTranslations("common"),
    getLocale().then(formatters),
  ]);
  const { lesson: item } = view;
  const lang = contentLang(view);
  const outline = pageOutline(view.content);
  const sources = view.sources.filter(
    (source) => source.url.startsWith("https://") && isSafeHref(source.url),
  );
  const level = view.level >= 1 && view.level <= 3 ? tc(`levels.${view.level as 1 | 2 | 3}`) : null;
  const hasPrerequisites = view.prerequisites.length + view.prerequisitesText.length > 0;

  return (
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-8">
      <article
        data-reading-page=""
        className={cn(
          "text-16 text-body flex w-full min-w-0 flex-col gap-5 leading-[1.75]",
          readingMeasure(lang),
        )}
      >
        <h2
          lang={lang}
          className="font-heading text-32 text-fg m-0 leading-[1.2] font-bold wrap-anywhere"
        >
          {item.title}
        </h2>
        <p className="text-14 text-subtle m-0">
          <DotList
            items={[
              level ? t("level", { level }) : null,
              view.lastChecked ? tr("lastChecked", { date: f.date(view.lastChecked) }) : null,
            ]}
          />
        </p>
        {view.localeFallback ? <FallbackNotice /> : null}
        {view.summary ? (
          <p lang={lang} className="text-18 text-subtle m-0">
            {view.summary}
          </p>
        ) : null}

        {view.goals.length > 0 ? (
          <Part id="lesson-goals" title={t("goals")}>
            <ul lang={lang} className="m-0 flex list-disc flex-col gap-2 pl-6">
              {view.goals.map((goal, i) => (
                <li key={i}>{goal}</li>
              ))}
            </ul>
          </Part>
        ) : null}

        {hasPrerequisites ? (
          <Part id="lesson-prerequisites" title={t("prerequisites")}>
            <ul className={list}>
              {view.prerequisites.map((lesson) => (
                <li key={lesson.id} data-done={lesson.done} className="flex items-baseline gap-2.5">
                  <span
                    aria-hidden="true"
                    className={
                      lesson.done
                        ? "border-green-light text-green-light flex size-[18px] flex-none translate-y-[3px] items-center justify-center rounded-full border"
                        : "border-line-stronger size-[18px] flex-none translate-y-[3px] rounded-full border"
                    }
                  >
                    {lesson.done ? <CheckIcon size={11} /> : null}
                  </span>
                  <span>
                    <Link
                      href={`${routes.learn}/${courseSlug}/${lesson.slug}`}
                      lang={lang}
                      className="underline underline-offset-2"
                    >
                      {lesson.title}
                    </Link>{" "}
                    <span className="text-14 text-subtle">
                      ({lesson.done ? t("prerequisiteDone") : t("prerequisiteTodo")})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            {view.prerequisitesText.length > 0 ? (
              <ul lang={lang} className="m-0 flex list-disc flex-col gap-2 pl-6">
                {view.prerequisitesText.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
            ) : null}
          </Part>
        ) : null}

        <LessonBlocks view={view} courseSlug={courseSlug} />

        {view.relatedLabs.length > 0 ? (
          <Part id="lesson-labs" title={t("relatedLabs")}>
            <ul className={list}>
              {view.relatedLabs.map((lab) => (
                <li key={lab.id}>
                  {/* A lab has no page of its own: the catalogue starts it. Its title is Uzbek
                      (the lab list has no titles per language yet, backend D-249). */}
                  <Link
                    href={routes.play}
                    lang={CONTENT_LANG}
                    className="underline underline-offset-2"
                  >
                    {lab.title}
                  </Link>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {sources.length > 0 ? (
          <Part id="lesson-sources" title={tr("sources")}>
            <ol data-sources="" className="m-0 flex list-decimal flex-col gap-2 pl-6">
              {sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    rel="noopener noreferrer"
                    lang={lang}
                    className="wrap-anywhere underline underline-offset-2"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ol>
          </Part>
        ) : null}

        {view.toolVersions.length > 0 ? (
          <p className="text-14 text-subtle m-0">
            {tr("toolVersions")}:{" "}
            <span data-i18n-skip="" className="font-mono">
              {view.toolVersions.map(({ tool, version }) => `${tool} ${version}`).join(", ")}
            </span>
          </p>
        ) : null}

        {children}
      </article>

      {/* The column keeps its place before the outline's script runs, so nothing moves. */}
      <div
        className={cn("w-[220px] flex-none py-2 max-[1279px]:w-full", readingMeasureWrapped(lang))}
      >
        <Outline
          items={outline}
          label={tr("toc")}
          lang={lang}
          className="min-[1280px]:sticky min-[1280px]:top-6"
        />
      </div>
      <LessonResume
        key={item.id}
        lessonId={item.id}
        headings={outline.map((heading) => heading.id)}
        anchor={view.anchor && outline.some(({ id }) => id === view.anchor) ? view.anchor : null}
        labels={{ resume: t("resume"), start: t("resumeStart"), close: tc("close") }}
      />
    </div>
  );
}

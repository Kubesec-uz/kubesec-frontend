import type { Schemas } from "@kubesec/api-client";
import { Badge, Button, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

/** A live lesson of the class: when, what state, where to go. */
export function LessonRow({ lesson }: { lesson: Schemas["LiveLesson"] }) {
  const t = useTranslations("classes.lesson");
  const f = useFormat();
  const live = lesson.state === "live";
  const recording = lesson.state === "recording_ready";
  return (
    <Card
      asChild
      tone={live ? "danger" : "surface"}
      className="flex flex-wrap items-center gap-3 p-4"
    >
      <li>
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
          <span lang={CONTENT_LANG} className="text-15 text-fg font-semibold">
            {lesson.title}
          </span>
          <span className="text-12 text-muted">
            {f.date(lesson.startsAt)}, {f.time(lesson.startsAt)} ·{" "}
            {t("minutes", { n: lesson.durationMin })}
            {lesson.teacherName ? (
              <>
                {" · "}
                <span lang={CONTENT_LANG}>{lesson.teacherName}</span>
              </>
            ) : null}
          </span>
        </div>
        {live ? (
          <Badge tone="danger" variant="solid" size="sm">
            {t("live")}
          </Badge>
        ) : (
          <Badge tone={recording ? "green" : "muted"} variant="soft" size="sm">
            {t(lesson.state)}
          </Badge>
        )}
        <Button asChild variant={live ? "gradient" : "outline"} size="sm">
          <Link href={routes.liveLesson(lesson.id)}>
            {live ? t("join") : recording ? t("watch") : t("open")}
          </Link>
        </Button>
      </li>
    </Card>
  );
}

export function LessonList({ lessons }: { lessons: Schemas["LiveLesson"][] }) {
  const t = useTranslations("classes.lesson");
  if (lessons.length === 0) return <p className="text-14 text-muted m-0">{t("empty")}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {lessons.map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} />
      ))}
    </ul>
  );
}

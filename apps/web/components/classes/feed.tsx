import { Avatar, Badge, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { KindBadge } from "@/components/classes/status-badge";
import { LessonRow } from "@/components/classes/lesson-row";
import { inLang } from "@/components/content";
import { initials, type FeedEntry } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";

/** The class feed: announcements, new-assignment posts and the live lessons, newest first. */
export function Feed({ entries }: { entries: FeedEntry[] }) {
  const t = useTranslations("classes.feed");
  const f = useFormat();
  if (entries.length === 0) return <p className="text-14 text-muted m-0">{t("empty")}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
      {entries.map((entry) => {
        if (entry.type === "live") return <LessonRow key={entry.id} lesson={entry.lesson} />;
        if (entry.type === "announcement") {
          const { announcement } = entry;
          return (
            <Card key={entry.id} asChild tone="surface" className="flex gap-3.5 p-4">
              <li>
                <Avatar initials={initials(announcement.author.name)} size={38} />
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-14 text-fg">
                    <b lang={CONTENT_LANG}>{announcement.author.name}</b>{" "}
                    <span className="text-subtle">· {f.date(entry.at)}</span>
                  </span>
                  <p
                    lang={CONTENT_LANG}
                    className="text-15 text-body m-0 break-words whitespace-pre-line"
                  >
                    {announcement.body}
                  </p>
                </div>
              </li>
            </Card>
          );
        }
        const { assignment } = entry;
        return (
          <Card key={entry.id} asChild tone="surface" className="flex gap-3.5 p-4">
            <li>
              <span
                aria-hidden="true"
                className="bg-accent-soft text-accent flex size-[38px] shrink-0 items-center justify-center rounded-full"
              >
                ★
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-14 text-fg">
                  <b>KubeSec</b> <span className="text-subtle">· {f.date(entry.at)}</span>
                </span>
                <p className="text-15 text-body m-0 flex flex-wrap items-center gap-2">
                  <Badge tone="blue" variant="outline" size="sm">
                    {t("assignment")}
                  </Badge>
                  <KindBadge target={assignment.target} />
                  <span>
                    {t.rich("assignmentText", {
                      title: assignment.target.title ?? assignment.target.courseTitle ?? "",
                      date: assignment.dueAt ? f.date(assignment.dueAt) : "—",
                      content: inLang(),
                    })}
                  </span>
                </p>
              </div>
            </li>
          </Card>
        );
      })}
    </ul>
  );
}

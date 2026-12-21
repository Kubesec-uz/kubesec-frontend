import type { Schemas } from "@kubesec/api-client";
import { Badge, Card, ProgressBar } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { DotList, inLang } from "@/components/content";
import { Link } from "@/i18n/navigation";
import { CONTENT_LANG } from "@/lib/content-lang";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

/** A class in "Sinfxonalarim": name, teacher, group, progress, the next deadline. */
export function ClassCard({ item }: { item: Schemas["ClassCard"] }) {
  const t = useTranslations("classes.card");
  const f = useFormat();
  const teacher = item.role === "teacher";
  return (
    <Card tone="surface" lift asChild className="flex flex-col gap-3 p-5">
      <Link href={routes.classPage(item.id)}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {item.subject ? (
              <p lang={CONTENT_LANG} className="text-12 text-subtle m-0">
                {item.subject}
              </p>
            ) : null}
            <h2 lang={CONTENT_LANG} className="font-heading text-18 text-fg m-0 font-bold">
              {item.name}
            </h2>
          </div>
          {teacher ? (
            <Badge tone="blue" variant="soft" size="sm">
              {t("teacher")}
            </Badge>
          ) : null}
        </div>
        <p className="text-13 text-muted m-0">
          <DotList
            items={[
              item.owner.name ? <span lang={CONTENT_LANG}>{item.owner.name}</span> : null,
              item.group ? <span lang={CONTENT_LANG}>{item.group}</span> : null,
              t("students", { n: item.students }),
            ]}
          />
        </p>
        {teacher ? null : (
          <div className="flex flex-col gap-1.5">
            <ProgressBar
              value={item.progressPercent}
              label={t("progress", { n: item.progressPercent })}
            />
            <span className="text-12 text-subtle">
              {t("progress", { n: item.progressPercent })}
            </span>
          </div>
        )}
        {item.archivedAt ? (
          <p className="text-12 text-subtle m-0">
            {t("archived", { date: f.date(item.archivedAt) })}
          </p>
        ) : item.nextDeadline ? (
          <p className="text-12 text-muted m-0">
            {t.rich("due", {
              title: item.nextDeadline.title,
              date: f.date(item.nextDeadline.dueAt),
              content: inLang(),
            })}
          </p>
        ) : null}
      </Link>
    </Card>
  );
}

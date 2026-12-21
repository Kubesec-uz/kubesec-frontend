import type { Schemas } from "@kubesec/api-client";
import { formatDate } from "@kubesec/api-client/format";
import { Badge, Card, ProgressBar } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

/** A class in "Sinfxonalarim": name, teacher, group, progress, the next deadline. */
export function ClassCard({ item }: { item: Schemas["ClassCard"] }) {
  const t = useTranslations("classes.card");
  const teacher = item.role === "teacher";
  return (
    <Card tone="surface" lift asChild className="flex flex-col gap-3 p-5">
      <Link href={routes.classPage(item.id)}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {item.subject ? <p className="text-12 text-subtle m-0">{item.subject}</p> : null}
            <h2 className="font-heading text-18 text-fg m-0 font-bold">{item.name}</h2>
          </div>
          {teacher ? (
            <Badge tone="blue" variant="soft" size="sm">
              {t("teacher")}
            </Badge>
          ) : null}
        </div>
        <p className="text-13 text-muted m-0">
          {[item.owner.name, item.group, t("students", { n: item.students })]
            .filter(Boolean)
            .join(" · ")}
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
            {t("archived", { date: formatDate(item.archivedAt) })}
          </p>
        ) : item.nextDeadline ? (
          <p className="text-12 text-muted m-0">
            {t("due", {
              title: item.nextDeadline.title,
              date: formatDate(item.nextDeadline.dueAt),
            })}
          </p>
        ) : null}
      </Link>
    </Card>
  );
}

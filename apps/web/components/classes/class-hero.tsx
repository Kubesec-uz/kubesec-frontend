import type { Schemas } from "@kubesec/api-client";
import { Badge, Breadcrumb } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { CONTENT_LANG } from "@/lib/content-lang";
import { routes } from "@/lib/routes";

/** Blue header of a class: breadcrumb, name, teacher, group, size and (when allowed) the code. */
export function ClassHero({
  detail,
  teacher,
}: {
  detail: Schemas["ClassDetail"];
  teacher: boolean;
}) {
  const t = useTranslations("classes.header");
  return (
    <div className="max-w-page mx-auto box-content px-6">
      <section
        aria-labelledby="class-title"
        className="rounded-card-large border-line-accent flex flex-wrap items-end justify-between gap-5 border bg-gradient-to-br from-[#12275a] to-[#0c1631] p-8"
      >
        <div className="flex min-w-0 flex-col gap-2">
          <Breadcrumb
            label={t("breadcrumb")}
            items={[
              { label: t("classes"), href: routes.classes },
              { label: <span lang={CONTENT_LANG}>{detail.name}</span> },
            ]}
          />
          <h1
            id="class-title"
            lang={CONTENT_LANG}
            className="font-heading text-40 text-fg m-0 font-bold"
          >
            {detail.name}
          </h1>
          <p className="text-15 text-muted m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {teacher ? (
              <Badge tone="blue" variant="soft" size="sm">
                {t("teacher")}
              </Badge>
            ) : (
              <span lang={CONTENT_LANG}>{detail.owner.name}</span>
            )}
            {detail.group ? (
              <span>
                · <span lang={CONTENT_LANG}>{detail.group}</span>
              </span>
            ) : null}
            <span>· {t("students", { n: detail.students })}</span>
            {detail.archivedAt ? (
              <Badge tone="muted" variant="soft" size="sm">
                {t("archived")}
              </Badge>
            ) : null}
          </p>
        </div>
        {detail.joinCode ? (
          <div className="border-line-strong bg-overlay-panel text-13 text-muted flex items-center gap-2.5 rounded-lg border px-4 py-3">
            {t("code")}
            <code data-testid="class-code" className="text-16 text-fg font-mono tracking-[0.12em]">
              {detail.joinCode.code}
            </code>
          </div>
        ) : null}
      </section>
    </div>
  );
}

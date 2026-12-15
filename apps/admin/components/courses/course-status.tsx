"use client";

import type { Schemas } from "@kubesec/api-client";
import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import { updateCourse } from "@/lib/actions/courses";
import { outlineButton } from "@/lib/buttons";
import { CONTENT_STATUSES } from "@/lib/options";

/** Moves a course between draft, review and published. */
export function CourseStatus({ id, status }: { id: string; status: Schemas["ContentStatus"] }) {
  const t = useTranslations("courseEditor");
  return (
    <div className="flex flex-wrap gap-2.5">
      {CONTENT_STATUSES.filter((next) => next !== status).map((next) => (
        <ActionButton
          key={next}
          run={() => updateCourse(id, { status: next })}
          {...(next === "published" ? {} : outlineButton)}
        >
          {t(`setStatus.${next}`)}
        </ActionButton>
      ))}
    </div>
  );
}

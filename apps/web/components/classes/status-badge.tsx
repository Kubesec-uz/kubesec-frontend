import type { Schemas } from "@kubesec/api-client";
import { Badge } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { statusTone, targetBadge } from "@/lib/classroom";

/** "Bajarildi", "Kechikdi", "Kutilmoqda", "Muddat o'tdi". */
export function StatusBadge({ status }: { status: Schemas["AssignmentStatus"] }) {
  const t = useTranslations("classes.status");
  return (
    <Badge tone={statusTone[status]} variant="soft" size="sm">
      {t(status)}
    </Badge>
  );
}

/** Lab, Video, Test, Kurs …: what the assignment points at (D-71). */
export function KindBadge({ target }: { target: Schemas["AssignmentTarget"] }) {
  const t = useTranslations("classes.kind");
  const { key, tone } = targetBadge(target);
  return (
    <Badge tone={tone} variant="soft" size="sm">
      {t(key)}
    </Badge>
  );
}

import type { Schemas } from "@kubesec/api-client";
import { Avatar, Badge, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { initials } from "@/lib/classroom";
import { CONTENT_LANG } from "@/lib/content-lang";

/** A student's view of the roster: names and roles. */
export function MembersList({ members }: { members: Schemas["ClassMember"][] }) {
  const t = useTranslations("classes.roster");
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))] gap-3 p-0">
      {members.map((member) => (
        <Card key={member.userId} asChild tone="surface" className="flex items-center gap-3 p-3.5">
          <li>
            <Avatar initials={initials(member.name)} size={38} />
            <span
              lang={member.name ? CONTENT_LANG : undefined}
              className="text-15 text-fg min-w-0 flex-1 truncate"
            >
              {member.name ?? "—"}
            </span>
            {member.role === "teacher" ? (
              <Badge tone="blue" variant="soft" size="sm">
                {member.owner ? t("owner") : t("teacher")}
              </Badge>
            ) : null}
          </li>
        </Card>
      ))}
    </ul>
  );
}

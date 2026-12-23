import { useTranslations } from "next-intl";
import { FilterLinks } from "@/components/filter-links";
import { routes } from "@/lib/navigation";

/** The two lists of the CTF section: events and challenges. */
export function CtfNav({ active }: { active: "events" | "challenges" }) {
  const t = useTranslations("ctf.nav");
  return (
    <FilterLinks
      label={t("label")}
      items={[
        { key: "events", label: t("events"), href: routes.ctfEvents, active: active === "events" },
        {
          key: "challenges",
          label: t("challenges"),
          href: routes.ctfChallenges,
          active: active === "challenges",
        },
      ]}
    />
  );
}

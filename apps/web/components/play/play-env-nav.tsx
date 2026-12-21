import { SegmentedNav, SegmentedNavLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

/**
 * Under "Erkin muhitlar": all playgrounds (/play/free) or the learner's own ("Serverlarim",
 * /play/servers). These were the Playgrounds board's two tabs before /play got its catalogue.
 */
export async function PlayEnvNav({ active }: { active: "all" | "servers" }) {
  const t = await getTranslations("play.envNav");
  return (
    <SegmentedNav aria-label={t("label")}>
      <SegmentedNavLink active={active === "all"}>
        <Link href={routes.playFree}>{t("all")}</Link>
      </SegmentedNavLink>
      <SegmentedNavLink active={active === "servers"}>
        <Link href={routes.playServers}>{t("servers")}</Link>
      </SegmentedNavLink>
    </SegmentedNav>
  );
}

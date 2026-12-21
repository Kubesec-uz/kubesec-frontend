import { TabLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routes } from "@/lib/routes";

export type PlayTab = "labs" | "free";

/**
 * The strip at the foot of /play's heroes (the v2.4 Labs board): "Topshiriqli lablar" (/play),
 * "Erkin muhitlar" (/play/free, and its /play/servers) and "CTF arena" (/ctf, its own section).
 * Left-aligned, 32px apart, 15px semibold, the chosen one blue with a 2px blue line, over a line
 * as wide as the page. At 390px the three do not fit: the strip scrolls sideways.
 */
export async function PlayTabs({ active }: { active: PlayTab }) {
  const t = await getTranslations("play");
  const tab = "min-h-[49px] shrink-0 px-1 text-15 tracking-[normal] whitespace-nowrap";
  return (
    <nav
      aria-label={t("tabsLabel")}
      className="border-line flex [scrollbar-width:none] gap-8 overflow-x-auto border-b"
    >
      <TabLink tone="accent" active={active === "labs"} className={tab}>
        <Link href={routes.play}>{t("tabs.labs")}</Link>
      </TabLink>
      <TabLink tone="accent" active={active === "free"} className={tab}>
        <Link href={routes.playFree}>{t("tabs.free")}</Link>
      </TabLink>
      <TabLink tone="accent" className={tab}>
        <Link href={routes.ctf}>{t("tabs.ctf")}</Link>
      </TabLink>
    </nav>
  );
}

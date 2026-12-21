import { TabLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { routes } from "@/lib/routes";

export type PlayTab = "labs" | "free";

/**
 * The strip under /play's hero: "Topshiriqli lablar" (/play), "Erkin muhitlar" (/play/free, and
 * its /play/servers) and "CTF arena" (/ctf, its own section). The Playgrounds board's strip: 15px
 * padding and a 2px line. At 390px the three do not fit: the strip scrolls sideways.
 */
export async function PlayTabs({ active }: { active: PlayTab }) {
  const t = await getTranslations("play");
  const tab = "min-h-[49px] shrink-0 whitespace-nowrap";
  return (
    <div className="border-line border-y">
      <nav
        aria-label={t("tabsLabel")}
        className="max-w-page mx-auto box-content flex [scrollbar-width:none] gap-6 overflow-x-auto px-6 sm:justify-center sm:gap-10"
      >
        <TabLink tone="green" active={active === "labs"} className={tab}>
          <Link href={routes.play}>{t("tabs.labs")}</Link>
        </TabLink>
        <TabLink tone="green" active={active === "free"} className={tab}>
          <Link href={routes.playFree}>{t("tabs.free")}</Link>
        </TabLink>
        <TabLink tone="green" className={tab}>
          <Link href={routes.ctf}>{t("tabs.ctf")}</Link>
        </TabLink>
      </nav>
    </div>
  );
}

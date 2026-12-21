import { PublicHeader } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getPublicHeaderProps } from "@/lib/navigation";
import { routes } from "@/lib/routes";
import { getSessionUser } from "@/auth";

/** The one public header (agreed): auth buttons when signed out, avatar when signed in. */
export async function SiteHeader() {
  const [props, user, t] = await Promise.all([
    getPublicHeaderProps(),
    getSessionUser(),
    getTranslations("common"),
  ]);
  return (
    <PublicHeader
      {...props}
      languageMenu={<LocaleSwitcher signedIn={user !== null} />}
      user={
        user
          ? {
              initials: user.initials,
              href: routes.profile,
              label: `${t("profile")} ${user.initials}`,
            }
          : undefined
      }
    />
  );
}

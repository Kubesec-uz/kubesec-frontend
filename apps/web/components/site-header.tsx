import { PublicHeader } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import { getPublicHeaderProps, routes } from "@/lib/navigation";
import { getSessionUser } from "@/lib/session";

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
      user={
        user ? { initials: user.initials, href: routes.profile, label: t("profile") } : undefined
      }
    />
  );
}

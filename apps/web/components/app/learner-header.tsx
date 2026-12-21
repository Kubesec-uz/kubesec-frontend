import { AppHeader } from "@kubesec/ui";
import { cache } from "react";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { loadOptional } from "@/lib/api";
import { getLearner } from "@/lib/learner";
import { getAppHeaderProps } from "@/lib/navigation";

const getUnreadCount = cache(async () => {
  const page = await loadOptional((api) =>
    api.GET("/api/v1/me/notifications", { params: { query: { limit: 1 } } }),
  );
  return page?.unreadCount ?? 0;
});

/**
 * The learner AppHeader; the highlighted item follows the path. `quick`: without asking the API
 * for unread notifications (no dot), for loading layouts that must not wait for data.
 */
export async function LearnerHeader({ quick = false }: { quick?: boolean }) {
  const [{ initials }, unread] = await Promise.all([getLearner(), quick ? 0 : getUnreadCount()]);
  return (
    <AppHeader
      {...await getAppHeaderProps({ initials, unread: unread > 0 })}
      languageMenu={<LocaleSwitcher signedIn />}
    />
  );
}

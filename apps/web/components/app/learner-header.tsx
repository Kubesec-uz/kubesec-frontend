import { AppHeader } from "@kubesec/ui";
import { cache } from "react";
import { loadOptional } from "@/lib/api";
import { getLearner } from "@/lib/learner";
import { getAppHeaderProps } from "@/lib/navigation";

const getUnreadCount = cache(async () => {
  const page = await loadOptional((api) =>
    api.GET("/api/v1/me/notifications", { params: { query: { limit: 1 } } }),
  );
  return page?.unreadCount ?? 0;
});

/** The learner AppHeader; the highlighted item follows the path. */
export async function LearnerHeader() {
  const [{ initials }, unread] = await Promise.all([getLearner(), getUnreadCount()]);
  return <AppHeader {...await getAppHeaderProps({ initials, unread: unread > 0 })} />;
}

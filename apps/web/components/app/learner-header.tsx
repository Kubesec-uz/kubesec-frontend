import { AppHeader } from "@kubesec/ui";
import { getLearner } from "@/lib/learner";
import { getAppHeaderProps } from "@/lib/navigation";

/** The learner AppHeader; the highlighted item follows the path. */
export async function LearnerHeader() {
  const learner = await getLearner();
  return <AppHeader {...await getAppHeaderProps({ initials: learner.initials })} />;
}

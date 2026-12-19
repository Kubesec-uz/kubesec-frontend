import { getSessionUser } from "@/auth";
import { LearnerHeader } from "@/components/app/learner-header";
import { SiteHeader } from "@/components/site-header";

/** The learner's header when signed in, the public one for a signed-out viewer of a public lesson. */
export async function LiveHeader() {
  return (await getSessionUser()) ? <LearnerHeader /> : <SiteHeader />;
}

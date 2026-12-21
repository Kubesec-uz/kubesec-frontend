import type { ReactNode } from "react";
import { getLearner } from "@/lib/learner";

/**
 * Learner app (cabinet, lesson, lab, exam). Pages render their own header: on the dashboard and
 * results pages the header sits inside the hero background, and the focused screens use a slim
 * bar. The layout only enforces sign-in.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  await getLearner();
  return <div className="relative isolate min-h-screen">{children}</div>;
}

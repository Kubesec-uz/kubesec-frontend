import type { ReactNode } from "react";
import { LocaleOffer } from "@/components/locale-offer";
import { getLearner } from "@/lib/learner";

/**
 * Learner app (cabinet, lesson, lab, exam). Pages render their own header: on the dashboard and
 * results pages the header sits inside the hero background, and the focused screens use a slim
 * bar. The layout enforces sign-in and asks about a language picked on the sign-in page (D-19.50).
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  await getLearner();
  return (
    <div className="relative isolate min-h-screen">
      {children}
      <LocaleOffer />
    </div>
  );
}

import type { ReactNode } from "react";

/** Live pages are for signed-in learners and for visitors of public lessons: no sign-in wall. */
export default function LiveLayout({ children }: { children: ReactNode }) {
  return <div className="relative isolate min-h-screen">{children}</div>;
}

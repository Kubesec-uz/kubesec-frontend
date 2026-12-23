import { redirect } from "next/navigation";
import { routes } from "@/lib/navigation";

/** /ctf — the section's sidebar entry: it opens on the events. */
export default function CtfPage() {
  redirect(routes.ctfEvents);
}

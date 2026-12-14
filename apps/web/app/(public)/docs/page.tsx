import { redirect } from "next/navigation";
import { docHref, docPages } from "@/lib/mock/docs";

/** /docs opens the first tutorial (the only designed one). */
export default function DocsIndex() {
  const first = docPages[0]!;
  redirect(docHref(first.group, first.slug));
}

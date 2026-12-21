import { notFound, redirect } from "next/navigation";
import { load } from "@/lib/api";
import { docHref } from "@/lib/routes";

/** /docs opens the first tutorial. */
export default async function DocsIndex() {
  const groups = await load((api) => api.GET("/api/v1/docs"));
  const group = groups.find(({ items }) => items.length > 0);
  if (!group) notFound();
  redirect(docHref(group.slug, group.items[0]!.slug));
}

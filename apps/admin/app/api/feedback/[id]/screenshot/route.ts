import { api } from "@/lib/api";
import { isUuid } from "@/lib/params";

/**
 * A feedback message's screenshot. It can show somebody's personal data, so nothing keeps it: the
 * caller's own token asks core-api, which answers administrators only, and neither the browser nor
 * a proxy stores the answer.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = (status: number) =>
    new Response(null, { status, headers: { "cache-control": "no-store" } });
  const { id } = await params;
  if (!isUuid(id)) return refused(404);
  const client = await api();
  const answer = await client
    .GET("/api/v1/admin/feedback/{id}/screenshot", { params: { path: { id } }, parseAs: "stream" })
    .catch(() => null);
  if (!answer) return refused(502);
  const { data, response } = answer;
  if (!response.ok) return refused(response.status);
  const type = response.headers.get("content-type") ?? "";
  if (!/^image\/(png|jpeg|webp)$/.test(type)) return refused(502);
  return new Response(data as ReadableStream, {
    headers: {
      "content-type": type,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}

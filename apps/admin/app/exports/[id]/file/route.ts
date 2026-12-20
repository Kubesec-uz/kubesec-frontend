import { api } from "@/lib/api";
import { isUuid } from "@/lib/params";

/** Passes the CSV on: the browser has no access token for core-api. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const { data, response } = await (
    await api()
  ).GET("/api/v1/admin/exports/{id}/file", { params: { path: { id } }, parseAs: "stream" });
  if (!response.ok) return new Response(null, { status: response.status });
  const name = response.headers.get("content-disposition") ?? `attachment; filename="${id}.csv"`;
  return new Response(data, {
    headers: {
      "content-type": response.headers.get("content-type") ?? "text/csv; charset=utf-8",
      "content-disposition": name,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

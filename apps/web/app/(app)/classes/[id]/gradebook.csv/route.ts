import { getAccessToken } from "@/auth";
import { isUuid } from "@/lib/params";

/**
 * The gradebook as a CSV file. The browser cannot send the access token (it stays on the
 * server), so this handler asks the API with it and streams the answer on, unbuffered.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const token = await getAccessToken();
  if (!token) return new Response(null, { status: 401 });
  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  const answer = await fetch(`${base}/api/v1/classes/${encodeURIComponent(id)}/gradebook.csv`, {
    headers: { authorization: `Bearer ${token}`, accept: "text/csv" },
    cache: "no-store",
  });
  if (!answer.ok || !answer.body)
    return new Response(null, { status: answer.status === 404 ? 404 : 502 });
  return new Response(answer.body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="gradebook-${id}.csv"`,
      "cache-control": "no-store",
    },
  });
}
